import crypto from "node:crypto";

/**
 * Verifies a Shopify webhook's HMAC signature without loading or refreshing the shop's session.
 *
 * Why not `authenticate.webhook`? With `expiringOfflineAccessTokens` on, it loads the stored
 * offline session and, if the token has expired, tries to refresh it. After a shop uninstalls
 * the app that refresh is rejected, so `authenticate.webhook` throws a 500 and Shopify marks
 * app/uninstalled and shop/redact as failed (and keeps retrying). Those webhooks don't need an
 * Admin API client, so checking the signature is all we need.
 */
export async function verifyWebhook(request: Request) {
  if (request.method !== "POST") {
    throw new Response(undefined, { status: 405 });
  }

  const rawBody = await request.text();
  const hmac = request.headers.get("x-shopify-hmac-sha256") || "";
  const topicHeader = request.headers.get("x-shopify-topic") || "";
  const shop = request.headers.get("x-shopify-shop-domain") || "";
  const secret = process.env.SHOPIFY_API_SECRET || "";

  if (!hmac || !topicHeader || !shop || !secret) {
    throw new Response(undefined, { status: 400 });
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest();
  const received = Buffer.from(hmac, "base64");
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    throw new Response(undefined, { status: 401 });
  }

  let payload: any = {};
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    throw new Response(undefined, { status: 400 });
  }

  // "shop/redact" -> "SHOP_REDACT", same format authenticate.webhook returns
  const topic = topicHeader.toUpperCase().replace(/[/.]/g, "_");
  return { shop, topic, payload };
}
