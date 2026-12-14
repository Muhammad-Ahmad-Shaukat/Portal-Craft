import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { validateFieldValues } from "../lib/invoice-module";
import { resolveOrder, writeOrderFields } from "../lib/invoice-module.server";
import { authenticateApi } from "../lib/api-auth.server";
import { ApiError, readJsonBody, runApi } from "../lib/api-errors.server";

/**
 * Invoice fields API (Premium). For the merchant's own systems, not for browsers.
 *
 *   POST /api/v1/invoice-fields
 *   Authorization: Bearer acik_...
 *   X-Shop-Domain: your-store.myshopify.com   (must be the store the key belongs to)
 *   X-Request-Id: optional, your own id for this call (echoed back)
 *   { "order": "#1001", "fields": { "delivery_ref": "DR-55", "cost_center": "North" } }
 *     → saves the values on the order (merged with what's there; null removes a value)
 *
 *   GET /api/v1/invoice-fields?order=%231001   → the order's current values
 *
 * Values are checked against the field definitions in the app and stored in the order's
 * $app.invoice_fields metafield in Shopify (not in our database).
 * Errors: { error, code, request_id, fields? } — see api-errors.server.ts.
 */

const MAX_BYTES = 64_000;

function orderRef(v: unknown) {
  const ref = String(v ?? "").trim();
  if (!ref)
    throw new ApiError(
      400,
      "missing_id",
      'Say which order: an order number like "#1001" or its id.',
    );
  if (ref.length > 100)
    throw new ApiError(400, "missing_id", "The order reference is too long.");
  return ref;
}

export const loader = async ({ request }: LoaderFunctionArgs) =>
  runApi(request, "invoice-fields", async ({ setShop, headers }) => {
    const auth = await authenticateApi(request);
    setShop(auth.shop);
    Object.assign(headers, auth.headers);
    const ref = orderRef(new URL(request.url).searchParams.get("order"));
    const order = await resolveOrder(auth.admin, ref);
    if (!order) throw new ApiError(404, "not_found", `Order not found: ${ref}`);
    return {
      status: 200,
      data: {
        order: order.name,
        id: order.id,
        fields: order.invoiceFields?.jsonValue ?? {},
      },
    };
  });

export const action = async ({ request }: ActionFunctionArgs) =>
  runApi(request, "invoice-fields", async ({ setShop, headers }) => {
    if (request.method !== "POST") {
      headers.Allow = "GET, POST";
      throw new ApiError(
        405,
        "method_not_allowed",
        "Use POST to save values, GET to read them.",
      );
    }
    const body = await readJsonBody(request, MAX_BYTES);
    const auth = await authenticateApi(request);
    setShop(auth.shop);
    Object.assign(headers, auth.headers);
    if (!auth.fields.length)
      throw new ApiError(
        409,
        "no_fields_defined",
        "No fields are defined yet. Add them in the app under Invoice module.",
      );
    const { values, errors } = validateFieldValues(auth.fields, body.fields);
    if (Object.keys(errors).length)
      throw new ApiError(
        422,
        "validation_failed",
        "Some values are not valid; nothing was saved.",
        { fields: errors },
      );
    if (!Object.keys(values).length)
      throw new ApiError(
        400,
        "nothing_to_save",
        'No values sent. Use { "fields": { "your_key": "value" } }.',
      );
    const ref = orderRef(body.order);
    const order = await resolveOrder(auth.admin, ref);
    if (!order) throw new ApiError(404, "not_found", `Order not found: ${ref}`);
    const saved = await writeOrderFields(auth.admin, order, values);
    return {
      status: 200,
      data: { ok: true, order: order.name, id: order.id, fields: saved },
    };
  });
