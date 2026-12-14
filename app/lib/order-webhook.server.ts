import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import prisma from "../db.server";

/**
 * Premium: "Order webhooks". When Shopify tells us a new order was placed (orders/create),
 * we POST the full order to the merchant's own URL, signed with their secret.
 *
 * What the merchant's server receives:
 *   POST <their URL>
 *   Content-Type: application/json
 *   X-AccountCraft-Topic: orders/create        ("test" for the Send test button)
 *   X-AccountCraft-Shop-Domain: example.myshopify.com
 *   X-AccountCraft-Webhook-Id: <unique id per order event, the same if a call is repeated>
 *   X-AccountCraft-Hmac-Sha256: base64( HMAC-SHA256(raw body, their secret) )
 *   body: { topic, shop, sent_at, test, order: <Shopify's order webhook payload> }
 */

/** Time we wait for the merchant's server on each try. Failed tries are retried by the queue
 * (app/lib/order-queue.server.ts), so a slow server is never a lost order. */
const TIMEOUT_MS = 4000;
const USER_AGENT = "AccountCraft-Webhooks/1.0";

export function newWebhookSecret() {
  return "acwh_" + crypto.randomBytes(24).toString("hex");
}

export function signBody(body: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(body, "utf8").digest("base64");
}

/** Blocks addresses inside private networks, so the URL can't be used to reach our own servers. */
function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224 // multicast + reserved
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateIp(v6.slice(7));
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe8") ||
    v6.startsWith("fe9") ||
    v6.startsWith("fea") ||
    v6.startsWith("feb") ||
    v6.startsWith("ff")
  );
}

export type UrlProblem = "invalid" | "https" | "private" | "unreachable";

/** Checks a merchant-entered URL. Returns null when it's fine, or the reason it isn't. */
export async function checkWebhookUrl(raw: string): Promise<UrlProblem | null> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return "invalid";
  }
  if (url.protocol !== "https:") return "https";
  if (url.username || url.password || raw.length > 2000) return "invalid";
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return "private";
  }
  if (net.isIP(host)) return isPrivateIp(host) ? "private" : null;
  try {
    const addrs = await dns.lookup(host, { all: true });
    if (!addrs.length) return "unreachable";
    if (addrs.some((a) => isPrivateIp(a.address))) return "private";
  } catch {
    return "unreachable";
  }
  return null;
}

type DeliverArgs = {
  shop: string;
  url: string;
  secret: string;
  topic: "orders/create" | "test";
  order: unknown;
  eventId?: string | null;
  orderId?: string | null;
  orderName?: string | null;
  /** Queue job this call belongs to, and which try it is (for the delivery log) */
  jobId?: string | null;
  attempt?: number;
};

export type DeliveryResult = { ok: boolean; status: number | null; error: string | null; durationMs: number };

/** Sends one call to the merchant's URL and records the result (without the order contents). */
export async function deliverOrderWebhook(a: DeliverArgs): Promise<DeliveryResult> {
  const test = a.topic === "test";
  const body = JSON.stringify({ topic: a.topic, shop: a.shop, sent_at: new Date().toISOString(), test, order: a.order });
  const started = Date.now();
  let status: number | null = null;
  let error: string | null = null;

  // Checked again on every send: a domain can be pointed somewhere else after it was saved
  const problem = await checkWebhookUrl(a.url);
  if (problem) {
    error = `url_${problem}`;
  } else {
    try {
      const res = await fetch(a.url, {
        method: "POST",
        redirect: "manual", // a redirect could lead into a private network; treat it as a failure
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
          "X-AccountCraft-Topic": a.topic,
          "X-AccountCraft-Shop-Domain": a.shop,
          "X-AccountCraft-Webhook-Id": a.eventId || `test-${crypto.randomUUID()}`,
          "X-AccountCraft-Hmac-Sha256": signBody(body, a.secret),
        },
        body,
      });
      status = res.status;
      await res.body?.cancel().catch(() => undefined); // we don't need their reply
      if (status < 200 || status >= 300) error = status >= 300 && status < 400 ? "redirect" : "http_status";
    } catch (e: any) {
      error = e?.name === "TimeoutError" || e?.name === "AbortError" ? "timeout" : "network";
    }
  }

  const result: DeliveryResult = { ok: !error, status, error, durationMs: Date.now() - started };
  await prisma.webhookDelivery
    .create({
      data: {
        shop: a.shop,
        jobId: a.jobId || null,
        attempt: a.attempt ?? 1,
        eventId: a.eventId || null,
        orderId: a.orderId || null,
        orderName: a.orderName || null,
        url: a.url,
        test,
        ok: result.ok,
        status,
        error,
        durationMs: result.durationMs,
      },
    })
    .catch((e) => console.error("Could not record webhook delivery", e));
  return result;
}

/** Keeps the delivery log small: only the latest 200 rows per store. */
export async function trimDeliveries(shop: string) {
  const old = await prisma.webhookDelivery.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    skip: 200,
    select: { id: true },
  });
  if (old.length) await prisma.webhookDelivery.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
}

/** A small made-up order for the "Send test" button, shaped like Shopify's orders/create payload. */
export function sampleOrder(shop: string) {
  const now = new Date().toISOString();
  return {
    id: 1000000000001,
    admin_graphql_api_id: "gid://shopify/Order/1000000000001",
    name: "#TEST1001",
    order_number: 1001,
    email: "customer@example.com",
    created_at: now,
    currency: "USD",
    financial_status: "paid",
    fulfillment_status: null,
    subtotal_price: "50.00",
    total_tax: "5.00",
    total_shipping_price_set: { shop_money: { amount: "5.00", currency_code: "USD" } },
    total_price: "60.00",
    customer: { id: 2000000000001, email: "customer@example.com", first_name: "Sample", last_name: "Customer" },
    shipping_address: {
      first_name: "Sample",
      last_name: "Customer",
      address1: "1 Example Street",
      city: "Example City",
      zip: "10001",
      country: "United States",
      country_code: "US",
    },
    line_items: [
      { id: 3000000000001, title: "Sample product", variant_title: "Default", sku: "SAMPLE-1", quantity: 2, price: "25.00" },
    ],
    note: `Test order from AccountCraft for ${shop}`,
  };
}
