import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { HttpError } from "../lib/storefront.server";
import { validateFieldValues } from "../lib/invoice-module";
import { resolveOrder, writeOrderFields } from "../lib/invoice-module.server";
import { apiReply, authenticateApi } from "../lib/api-auth.server";

/**
 * Invoice fields API (Premium). For the merchant's own systems, not for browsers.
 *
 *   POST /api/v1/invoice-fields
 *   Authorization: Bearer acik_...
 *   X-Shop-Domain: your-store.myshopify.com   (must be the store the key belongs to)
 *   { "order": "#1001", "fields": { "delivery_ref": "DR-55", "cost_center": "North" } }
 *     → saves the values on the order (merged with what's there; null removes a value)
 *
 *   GET /api/v1/invoice-fields?order=%231001   → the order's current values
 *
 * Values are checked against the field definitions in the app and stored in the order's
 * $app.invoice_fields metafield in Shopify (not in our database).
 */

const reply = (status: number, data: unknown) => apiReply(status, data);
// Login, store check, plan and the shared call limits live in api-auth.server.ts (also used by the Orders API)
const auth = (request: Request) => authenticateApi(request);

function fail(e: unknown) {
  if (e instanceof Response) return e;
  if (e instanceof HttpError) return reply(e.status, { error: e.message });
  console.error("Invoice fields API error", e);
  return reply(500, { error: "Something went wrong. Please try again." });
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    const { admin } = await auth(request);
    const ref = new URL(request.url).searchParams.get("order") || "";
    const order = await resolveOrder(admin, ref);
    if (!order) return reply(404, { error: `Order not found: ${ref}` });
    return reply(200, { order: order.name, id: order.id, fields: order.invoiceFields?.jsonValue ?? {} });
  } catch (e) {
    return fail(e);
  }
};

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    if (request.method !== "POST") return reply(405, { error: "Use POST" });
    const { admin, fields } = await auth(request);
    const text = await request.text();
    if (text.length > 64_000) return reply(413, { error: "Request body too large" });
    let body: any;
    try {
      body = JSON.parse(text);
    } catch {
      return reply(400, { error: "Body must be JSON" });
    }
    if (!fields.length) return reply(400, { error: "No fields are defined yet. Add them in the app under Invoice module." });
    const { values, errors } = validateFieldValues(fields, body?.fields);
    if (Object.keys(errors).length) return reply(422, { error: "Some values are not valid; nothing was saved.", fields: errors });
    if (!Object.keys(values).length) return reply(400, { error: "No fields to save" });
    const order = await resolveOrder(admin, String(body?.order ?? ""));
    if (!order) return reply(404, { error: `Order not found: ${body?.order ?? ""}` });
    const saved = await writeOrderFields(admin, order, values);
    return reply(200, { ok: true, order: order.name, id: order.id, fields: saved });
  } catch (e) {
    return fail(e);
  }
};
