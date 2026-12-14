import type { ActionFunctionArgs } from "@remix-run/node";
import { verifyWebhook } from "../lib/webhook.server";
import { hasPlan, type PlanId } from "../lib/plans";
import { deliverOrderWebhook, trimDeliveries } from "../lib/order-webhook.server";
import db from "../db.server";

/**
 * orders/create → forwards the order to the merchant's own URL (Premium "Order webhooks").
 * We always answer Shopify with 200, even when the merchant's server fails: their server being
 * down must not make Shopify think our app is broken. Failures show in the app's delivery log.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const eventId = request.headers.get("x-shopify-webhook-id") || request.headers.get("x-shopify-event-id");
  const { shop, payload } = await verifyWebhook(request);

  try {
    const s = await db.shop.findUnique({
      where: { shop },
      select: { plan: true, orderWebhookEnabled: true, orderWebhookUrl: true, orderWebhookSecret: true },
    });
    if (!s || !s.orderWebhookEnabled || !s.orderWebhookUrl || !s.orderWebhookSecret) return new Response();
    if (!hasPlan(s.plan as PlanId, "premium")) return new Response();

    // Shopify can send the same webhook more than once; forward each order event only once
    if (eventId && (await db.webhookDelivery.findFirst({ where: { shop, eventId }, select: { id: true } }))) {
      return new Response();
    }

    const order = payload as any;
    const r = await deliverOrderWebhook({
      shop,
      url: s.orderWebhookUrl,
      secret: s.orderWebhookSecret,
      topic: "orders/create",
      order,
      eventId,
      orderId: order?.admin_graphql_api_id ?? (order?.id ? `gid://shopify/Order/${order.id}` : null),
      orderName: order?.name ?? null,
    });
    if (!r.ok) console.warn(`Order webhook for ${shop} failed: ${r.error} ${r.status ?? ""}`);
    if (Math.random() < 0.05) await trimDeliveries(shop);
  } catch (e) {
    console.error(`Order webhook forwarding error for ${shop}`, e);
  }
  return new Response();
};
