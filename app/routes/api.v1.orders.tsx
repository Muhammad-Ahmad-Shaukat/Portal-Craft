import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import { HttpError } from "../lib/storefront.server";
import {
  apiReply,
  authenticateApi,
  chargeOrders,
} from "../lib/api-auth.server";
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
 * Orders API (Premium invoice module): for orders that live outside Shopify.
 *
 *   Headers (every call):
 *     Authorization: Bearer acik_...
 *     X-Shop-Domain: your-store.myshopify.com
 *     X-Order-Type: shopify-products | custom-products        (POST only)
 *
 *   POST   /api/v1/orders            one order { ... } or { "orders": [ ... ] } (max 50). Same id again replaces that order.
 *   GET    /api/v1/orders?id=ERP-1   read one order back
 *   DELETE /api/v1/orders?id=ERP-1   remove an order
 */

function fail(e: unknown) {
  if (e instanceof Response) return e;
  if (e instanceof HttpError) return apiReply(e.status, { error: e.message });
  console.error("Orders API error", e);
  return apiReply(500, {
    error: "Something went wrong on our side. Please try again.",
  });
}

const idParam = (request: Request) =>
  (new URL(request.url).searchParams.get("id") || "").trim().slice(0, 100);

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { shop, headers } = await authenticateApi(request);
    const id = idParam(request);
    if (!id)
      return apiReply(400, { error: "Add ?id=<your order id>" }, headers);
    const row = await prisma.externalOrder.findUnique({
      where: { shop_externalId: { shop, externalId: id } },
    });
    if (!row)
      return apiReply(404, { error: `Order not found: ${id}` }, headers);
    return apiReply(200, { order: apiView(row) }, headers);
  } catch (e) {
    return fail(e);
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    if (request.method === "DELETE") {
      const { shop, headers } = await authenticateApi(request);
      const id = idParam(request);
      if (!id)
        return apiReply(400, { error: "Add ?id=<your order id>" }, headers);
      const res = await prisma.externalOrder.deleteMany({
        where: { shop, externalId: id },
      });
      return res.count
        ? apiReply(200, { ok: true, deleted: id }, headers)
        : apiReply(404, { error: `Order not found: ${id}` }, headers);
    }
    if (request.method !== "POST")
      return apiReply(405, {
        error:
          "Use POST to send orders, GET to read one, DELETE to remove one.",
      });

    // Read and check the body before counting it against the daily limit
    const text = await request.text();
    if (text.length > API_LIMITS.requestBytes)
      return apiReply(413, {
        error: `Request too large (max ${API_LIMITS.requestBytes} bytes). Send fewer orders per request.`,
      });
    let body: any;
    try {
      body = JSON.parse(text);
    } catch {
      return apiReply(400, { error: "Body must be JSON." });
    }
    const list: unknown[] = Array.isArray(body?.orders) ? body.orders : [body];
    if (!list.length) return apiReply(400, { error: "No orders sent." });
    if (list.length > API_LIMITS.ordersPerRequest)
      return apiReply(413, {
        error: `Max ${API_LIMITS.ordersPerRequest} orders per request.`,
      });

    const { shop, admin, fields, headers } = await authenticateApi(request);

    const type = (request.headers.get("x-order-type") || "")
      .trim()
      .toLowerCase() as OrderType;
    if (!ORDER_TYPES.includes(type)) {
      return apiReply(
        400,
        {
          error:
            "Missing or unknown X-Order-Type header. Use X-Order-Type: shopify-products or X-Order-Type: custom-products.",
        },
        headers,
      );
    }
    const settings = await getInvoiceSettings(shop);
    if (!usesOrdersApi(settings.orderSource)) {
      return apiReply(
        409,
        {
          error:
            "Your invoice module only uses Shopify orders. In the app, open Invoice module and turn on orders from your own system first.",
        },
        headers,
      );
    }
    const accepted = acceptedTypes(settings.orderSource);
    if (!accepted.includes(type)) {
      return apiReply(
        409,
        {
          error: `Your store accepts X-Order-Type: ${accepted.join(" or ")}. To send ${type} orders, turn on that option in Invoice module.`,
        },
        headers,
      );
    }

    // Check every order; save the valid ones and report problems for the rest
    const checked = list.map((o) => validateExternalOrder(o, type, fields));
    const valid = checked.flatMap((c, i) =>
      c.order ? [{ i, order: c.order }] : [],
    );
    const ids = valid.map((v) => v.order.externalId);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupes.length)
      return apiReply(
        422,
        {
          error: `The same id appears more than once in this request: ${[...new Set(dupes)].join(", ")}`,
        },
        headers,
      );

    // Only orders that passed the checks count towards the daily limit
    if (valid.length) {
      const today = await chargeOrders(shop, valid.length);
      headers["X-Orders-Remaining-Day"] = String(
        Math.max(0, API_LIMITS.ordersPerDay - today),
      );
    }
    const saved = valid.length
      ? await saveExternalOrders(
          admin,
          shop,
          valid.map((v) => v.order),
        )
      : [];
    const results = checked.map((c, i) => {
      if (!c.order)
        return {
          index: i,
          id: (list[i] as any)?.id ?? null,
          status: "error",
          errors: c.errors,
        };
      const r = saved[valid.findIndex((v) => v.i === i)];
      return { index: i, ...r };
    });
    const okCount = results.filter((r) => r.status !== "error").length;
    const status = okCount === results.length ? 200 : okCount === 0 ? 422 : 207;
    if (!Array.isArray(body?.orders)) {
      const r = results[0];
      return apiReply(
        status,
        r.status === "error"
          ? {
              error: "The order was not saved. Fix these fields:",
              fields: r.errors,
            }
          : { ok: true, ...r },
        headers,
      );
    }
    return apiReply(
      status,
      {
        ok: okCount === results.length,
        saved: okCount,
        failed: results.length - okCount,
        results,
      },
      headers,
    );
  } catch (e) {
    return fail(e);
  }
};
