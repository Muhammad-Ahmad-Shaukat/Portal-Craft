import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import {
  authenticateApi,
  chargeOrders,
  refundOrders,
} from "../lib/api-auth.server";
import { ApiError, readJsonBody, runApi } from "../lib/api-errors.server";
import { getInvoiceSettings } from "../lib/invoice-module.server";
import {
  API_LIMITS,
  ORDER_TYPES,
  acceptedTypes,
  usesOrdersApi,
  validateExternalOrder,
  type OrderType,
} from "../lib/external-orders";
import { apiView, saveExternalOrders } from "../lib/external-orders.server";

/**
 * AccountCraft Orders API (Premium invoice module): for orders that live outside Shopify.
 * The orders are stored by AccountCraft (not in Shopify) and shown in customers' invoice tables.
 *
 *   Headers (every call):
 *     Authorization: Bearer acik_...
 *     X-Shop-Domain: your-store.myshopify.com
 *     X-Order-Type: shopify-products | custom-products        (POST only)
 *     X-Request-Id: optional, your own id for this call (echoed back)
 *
 *   POST   /api/v1/orders            one order { ... } or { "orders": [ ... ] } (max 50). Same id again replaces that order.
 *   GET    /api/v1/orders?id=ERP-1   read one order back
 *   DELETE /api/v1/orders?id=ERP-1   remove an order
 *
 * Errors: { error, code, request_id, fields? } — see api-errors.server.ts. Every call is safe to retry.
 */

const ALLOWED = "GET, POST, DELETE";

function idParam(request: Request) {
  const id = (new URL(request.url).searchParams.get("id") || "").trim();
  if (!id)
    throw new ApiError(
      400,
      "missing_id",
      "Add the order id to the address: ?id=<your order id>",
    );
  if (id.length > 100)
    throw new ApiError(
      400,
      "missing_id",
      "The order id is too long (max 100 characters).",
    );
  return id;
}

export const loader = async ({ request }: LoaderFunctionArgs) =>
  runApi(request, "orders", async ({ setShop, headers }) => {
    const auth = await authenticateApi(request);
    setShop(auth.shop);
    Object.assign(headers, auth.headers);
    const id = idParam(request);
    const row = await prisma.externalOrder.findUnique({
      where: { shop_externalId: { shop: auth.shop, externalId: id } },
    });
    if (!row) throw new ApiError(404, "not_found", `Order not found: ${id}`);
    return { status: 200, data: { order: apiView(row) } };
  });

export const action = async ({ request }: ActionFunctionArgs) =>
  runApi(request, "orders", async ({ setShop, headers }) => {
    if (request.method !== "POST" && request.method !== "DELETE") {
      headers.Allow = ALLOWED;
      throw new ApiError(
        405,
        "method_not_allowed",
        "Use POST to send orders, GET to read one, DELETE to remove one.",
      );
    }

    if (request.method === "DELETE") {
      const auth = await authenticateApi(request);
      setShop(auth.shop);
      Object.assign(headers, auth.headers);
      const id = idParam(request);
      const res = await prisma.externalOrder.deleteMany({
        where: { shop: auth.shop, externalId: id },
      });
      if (!res.count)
        throw new ApiError(404, "not_found", `Order not found: ${id}`);
      return { status: 200, data: { ok: true, deleted: id } };
    }

    // Check the body before anything is counted against the limits
    const body = await readJsonBody(request, API_LIMITS.requestBytes);
    const isBatch = "orders" in body;
    if (isBatch && !Array.isArray(body.orders))
      throw new ApiError(
        400,
        "invalid_body",
        '"orders" must be a list: { "orders": [ { ... }, { ... } ] }',
      );
    const list: unknown[] = isBatch ? body.orders : [body];
    if (!list.length)
      throw new ApiError(
        400,
        "no_orders",
        "No orders sent: the orders list is empty.",
      );
    if (list.length > API_LIMITS.ordersPerRequest)
      throw new ApiError(
        413,
        "too_many_orders",
        `Max ${API_LIMITS.ordersPerRequest} orders per request. Split them over several requests.`,
      );

    const auth = await authenticateApi(request);
    setShop(auth.shop);
    Object.assign(headers, auth.headers);

    const rawType = (request.headers.get("x-order-type") || "")
      .trim()
      .toLowerCase();
    if (!ORDER_TYPES.includes(rawType as OrderType))
      throw new ApiError(
        400,
        "missing_order_type",
        "Missing or unknown X-Order-Type header. Use X-Order-Type: shopify-products or X-Order-Type: custom-products.",
      );
    const type = rawType as OrderType;

    const settings = await getInvoiceSettings(auth.shop);
    if (!usesOrdersApi(settings.orderSource))
      throw new ApiError(
        409,
        "orders_api_off",
        "Your invoice module only uses Shopify orders. In the app, open Invoice module and turn on orders from your own system first.",
      );
    const accepted = acceptedTypes(settings.orderSource);
    if (!accepted.includes(type))
      throw new ApiError(
        409,
        "order_type_off",
        `Your store accepts X-Order-Type: ${accepted.join(" or ")}. To send ${type} orders, turn on that option in Invoice module.`,
      );

    // Check every order; save the valid ones and report problems for the rest
    const checked = list.map((o) =>
      validateExternalOrder(o, type, auth.fields),
    );
    const valid = checked.flatMap((c, i) =>
      c.order ? [{ i, order: c.order }] : [],
    );
    const ids = valid.map((v) => v.order.externalId);
    const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
    if (dupes.length)
      throw new ApiError(
        422,
        "duplicate_ids",
        `The same id appears more than once in this request: ${dupes.join(", ")}. Nothing was saved.`,
      );

    // Only orders that pass the checks count towards the daily limit; given back if saving fails
    let charged = 0;
    let saved: Awaited<ReturnType<typeof saveExternalOrders>> = [];
    if (valid.length) {
      const today = await chargeOrders(auth.shop, valid.length);
      charged = valid.length;
      headers["X-Orders-Remaining-Day"] = String(
        Math.max(0, API_LIMITS.ordersPerDay - today),
      );
      try {
        saved = await saveExternalOrders(
          auth.admin,
          auth.shop,
          valid.map((v) => v.order),
        );
      } catch (e) {
        await refundOrders(auth.shop, charged);
        throw e;
      }
      // Orders refused by the Shopify product lookup weren't saved: don't count them
      const notSaved = saved.filter((r) => r.status === "error").length;
      if (notSaved) {
        await refundOrders(auth.shop, notSaved);
        headers["X-Orders-Remaining-Day"] = String(
          Math.max(0, API_LIMITS.ordersPerDay - today + notSaved),
        );
      }
    }

    const results = checked.map((c, i) => {
      if (!c.order)
        return {
          index: i,
          id: (list[i] as any)?.id ?? null,
          status: "error" as const,
          errors: c.errors,
        };
      return { index: i, ...saved[valid.findIndex((v) => v.i === i)] };
    });
    const okCount = results.filter((r) => r.status !== "error").length;

    if (!isBatch) {
      const r = results[0];
      if (r.status === "error")
        throw new ApiError(
          422,
          "validation_failed",
          "The order was not saved. Fix these fields:",
          { fields: r.errors },
        );
      return { status: 200, data: { ok: true, ...r } };
    }
    if (okCount === 0)
      throw new ApiError(
        422,
        "validation_failed",
        "No orders were saved. Each result lists what to fix.",
        {
          data: { ok: false, saved: 0, failed: results.length, results },
        },
      );
    return {
      status: okCount === results.length ? 200 : 207,
      data: {
        ok: okCount === results.length,
        saved: okCount,
        failed: results.length - okCount,
        results,
      },
    };
  });
