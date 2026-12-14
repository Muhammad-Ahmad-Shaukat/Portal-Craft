import type { ActionFunctionArgs } from "@remix-run/node";
import { verifyWebhook } from "../lib/webhook.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  // Signature check only: the shop's token can't be refreshed after uninstall (see verifyWebhook).
  const { shop, topic } = await verifyWebhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);

  // Can run more than once, and after sessions are already gone — deleteMany is safe either way.
  try {
    await db.session.deleteMany({ where: { shop } });
  } catch (e) {
    console.error(`Failed to delete sessions for ${shop}`, e);
    return new Response(undefined, { status: 500 }); // let Shopify retry
  }
  // Stop forwarding orders for a store that removed the app, and drop queued order data
  try {
    await db.shop.updateMany({ where: { shop }, data: { orderWebhookEnabled: false } });
    await db.orderWebhookJob.deleteMany({ where: { shop, status: { in: ["pending", "processing", "failed"] } } });
  } catch (e) {
    console.error(`Failed to stop order webhooks for ${shop}`, e);
  }
  return new Response();
};
