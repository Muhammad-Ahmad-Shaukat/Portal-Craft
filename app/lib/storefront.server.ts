// Helpers for requests coming from the customer account UI extension.
import crypto from "node:crypto";
import { authenticate, unauthenticated } from "../shopify.server";
import { getShopCached } from "../models/shop.server";
import type { PlanId } from "./plans";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Authenticates a request from the customer account extension.
 * Returns the shop domain, the logged-in customer's GID, a CORS wrapper and an Admin API client.
 */
export async function customerContext(request: Request) {
  const { sessionToken, cors } = await authenticate.public.customerAccount(request);
  const shop = new URL(String(sessionToken.dest)).hostname;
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
    throw new HttpError(
      401,
      "Please log in to see this. (If you're the developer: the app needs protected customer data access.)",
    );
  }
  return customerId;
}

export function json(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
  });
}

/** Wrap a handler so thrown HttpErrors become JSON with CORS headers. */
export async function handle(
  request: Request,
  fn: (ctx: Awaited<ReturnType<typeof customerContext>>) => Promise<unknown>,
) {
  let ctx: Awaited<ReturnType<typeof customerContext>>;
  try {
    ctx = await customerContext(request);
  } catch (e) {
    if (e instanceof Response) throw e; // OPTIONS preflight / 401 from Shopify lib
    throw e;
  }
  try {
    const data = await fn(ctx);
    return ctx.cors(json(data));
  } catch (e: any) {
    if (e instanceof Response) return ctx.cors(e);
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    return ctx.cors(
      json({ error: e instanceof HttpError ? e.message : "Something went wrong. Please try again." }, { status }),
    );
  }
}

// ---------- signed invoice links ----------

function secret() {
  return process.env.SHOPIFY_API_SECRET || "dev-secret";
}

export function signInvoice(shop: string, orderId: string, customerId: string, ttlSeconds = 60 * 60) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${shop}|${orderId}|${customerId}|${exp}`;
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("hex");
  const params = new URLSearchParams({ shop, order: orderId, customer: customerId, exp: String(exp), sig });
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
