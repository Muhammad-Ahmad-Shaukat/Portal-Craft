import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { unauthenticated } from "../shopify.server";
import prisma from "../db.server";
import { HttpError } from "../lib/storefront.server";
import { hasPlan, type PlanId } from "../lib/plans";
import { validateFieldValues } from "../lib/invoice-module";
import { resolveOrder, shopForApiKey, writeOrderFields } from "../lib/invoice-module.server";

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

const reply = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Simple per-key rate limit (per server instance): 120 calls a minute
const hits = new Map<string, { at: number; n: number }>();
function rateLimited(key: string) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.at > 60_000) {
    hits.set(key, { at: now, n: 1 });
    return false;
  }
  h.n++;
  return h.n > 120;
}

/** "https://Shop.myshopify.com/" → "shop.myshopify.com"; anything that isn't a myshopify domain → "" */
function normalizeShop(v: string | null) {
  const d = (v || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(d) ? d : "";
}

async function auth(request: Request) {
  const key = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const found = key ? await shopForApiKey(key) : null;
  if (!found) throw reply(401, { error: "Invalid or missing API key. Send it as: Authorization: Bearer acik_..." });
  // The store must be named too, and must be the store the key belongs to: a key can never act on another store
  const shopHeader = normalizeShop(request.headers.get("x-shop-domain"));
  if (!shopHeader) throw reply(400, { error: "Missing store. Send it as: X-Shop-Domain: your-store.myshopify.com" });
  if (shopHeader !== found.shop) throw reply(401, { error: "This API key doesn't belong to that store." });
  if (rateLimited(key)) throw reply(429, { error: "Too many requests. Max 120 per minute." });
  const shop = await prisma.shop.findUnique({ where: { shop: found.shop }, select: { plan: true } });
  if (!shop || !hasPlan(shop.plan as PlanId, "premium")) throw reply(403, { error: "The invoice fields API needs the Premium plan." });
  const { admin } = await unauthenticated.admin(found.shop);
  return { shop: found.shop, fields: found.fields, admin };
}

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
