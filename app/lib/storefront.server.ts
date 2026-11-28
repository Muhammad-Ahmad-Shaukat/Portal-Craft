// Helpers for requests coming from the customer account UI extension.
import crypto from "node:crypto";
import { authenticate, unauthenticated } from "../shopify.server";
import { getShopCached } from "../models/shop.server";
import type { PlanId } from "./plans";
import { customerLang } from "../i18n/server";
import { customerText } from "../i18n/customer";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** "https://shop.myshopify.com", "shop.myshopify.com" or "shop.myshopify.com/admin" → "shop.myshopify.com" */
export function shopFromDest(dest: string): string {
  const host = dest.trim().replace(/^https?:\/\//i, "").split(/[/?#]/)[0].toLowerCase();
  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(host) ? host : "";
}

/**
 * Authenticates a request from the customer account extension.
 * Returns the shop domain, the logged-in customer's GID, a CORS wrapper and an Admin API client.
 */
export async function customerContext(request: Request) {
  const { sessionToken, cors } = await authenticate.public.customerAccount(request);
  // Customer account tokens send the bare shop domain ("shop.myshopify.com"); admin tokens send a full URL.
  const shop = shopFromDest(String(sessionToken.dest ?? ""));
  if (!shop) throw new Response(undefined, { status: 401 });
  const customerId = sessionToken.sub ? String(sessionToken.sub) : null;
  const shopRow = await getShopCached(shop);

  // Speed: only load the shop's Admin API session when an endpoint actually calls Shopify
  let adminPromise: ReturnType<typeof unauthenticated.admin> | null = null;
  const admin = {
    graphql: async (...args: Parameters<Awaited<ReturnType<typeof unauthenticated.admin>>["admin"]["graphql"]>) => {
      adminPromise ??= unauthenticated.admin(shop);
      return (await adminPromise).admin.graphql(...args);
    },
  };
  return {
    shop,
    customerId,
    cors,
    admin,
    shopRow,
    plan: shopRow.plan as PlanId,
  };
}

export function requireCustomer(customerId: string | null): string {
  if (!customerId) {
    // No customer id: not logged in, or the app isn't approved for protected customer data yet
    throw new HttpError(401, "Please log in to see this.");
  }
  return customerId;
}

export function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
  });
}

/** CORS headers for responses produced before we have Shopify's cors() helper (e.g. a failed login check). */
const FALLBACK_CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Expose-Headers": "X-Shopify-API-Request-Failure-Reauthorize-Url",
};

/**
 * Wrap a handler so every response — including errors — carries CORS headers.
 * Without them the browser hides the real problem and the customer only sees "Failed to fetch".
 */
export async function handle(
  request: Request,
  fn: (ctx: Awaited<ReturnType<typeof customerContext>>) => Promise<unknown>,
) {
  const lang = customerLang(request);
  let ctx: Awaited<ReturnType<typeof customerContext>>;
  try {
    ctx = await customerContext(request);
  } catch (e) {
    // The OPTIONS preflight already carries CORS headers
    if (e instanceof Response && e.headers.has("Access-Control-Allow-Origin")) throw e;
    const status = e instanceof Response ? e.status : 500;
    if (status >= 500) console.error("Customer request failed before auth", e);
    else console.warn(`Customer request rejected (${status}). Check SHOPIFY_API_KEY / SHOPIFY_API_SECRET on the server.`);
    const message =
      status === 401
        ? "We couldn't confirm your login. Please refresh the page or log in again."
        : "Something went wrong on our side. Please try again in a moment.";
    return json({ error: customerText(lang, message), code: status }, { status, headers: FALLBACK_CORS });
  }
  try {
    const data = await fn(ctx);
    return ctx.cors(json(data));
  } catch (e: any) {
    if (e instanceof Response) return ctx.cors(e);
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    return ctx.cors(
      json({ error: customerText(lang, e instanceof HttpError ? e.message : "Something went wrong. Please try again.") }, { status }),
    );
  }
}

// ---------- signed invoice links ----------

function secret() {
  return process.env.SHOPIFY_API_SECRET || "dev-secret";
}

export function signInvoice(shop: string, orderId: string, customerId: string, ttlSeconds = 60 * 60, lang = "en") {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${shop}|${orderId}|${customerId}|${exp}`;
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("hex");
  const params = new URLSearchParams({ shop, order: orderId, customer: customerId, exp: String(exp), sig });
  params.set("lang", lang); // not part of the signature: only changes the labels' language
  return `${process.env.SHOPIFY_APP_URL || ""}/invoice?${params.toString()}`;
}

export function verifyInvoice(params: URLSearchParams) {
  const shop = params.get("shop") || "";
  const orderId = params.get("order") || "";
  const customerId = params.get("customer") || "";
  const exp = Number(params.get("exp") || 0);
  const sig = params.get("sig") || "";
  if (!shop || !orderId || !customerId || !exp || exp < Date.now() / 1000) return null;
  const expected = crypto
    .createHmac("sha256", secret())
    .update(`${shop}|${orderId}|${customerId}|${exp}`)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return { shop, orderId, customerId };
}
