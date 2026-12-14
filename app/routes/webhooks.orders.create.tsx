import type { ActionFunctionArgs } from "@remix-run/node";
import { waitUntil } from "@vercel/functions";
import { verifyWebhook } from "../lib/webhook.server";
import { enqueueOrder, processJob } from "../lib/order-queue.server";

/**
 * orders/create → queues the order for the merchant's own URL (Premium "Order webhooks").
 *
 * The order is saved to the queue before we reply, so it can't be lost:
 *  - saved (or already saved) → 200, and it's sent right after the reply
 *  - saving failed (e.g. database down) → 500, so Shopify sends the webhook again later
 * The merchant's server being down never fails this webhook; the queue retries it instead.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const eventId = request.headers.get("x-shopify-webhook-id") || request.headers.get("x-shopify-event-id") || "";
  const { shop, payload } = await verifyWebhook(request);
  const order = payload as any;

  let jobId: string | undefined;
  try {
    // No event id should never happen; fall back to the order id so it still dedupes
    const r = await enqueueOrder(shop, eventId || `order-${order?.id ?? Date.now()}`, order);
    jobId = r.jobId;
  } catch (e) {
    console.error(`Could not queue order webhook for ${shop}`, e);
    return new Response(undefined, { status: 500 }); // Shopify will retry
  }

  // Send now without making Shopify wait. If this is cut short, the cron sends it within 5 minutes.
  if (jobId) {
    const id = jobId;
    waitUntil(processJob(id).catch((e) => console.error(`Order webhook job ${id} failed to start`, e)));
  }
  return new Response();
};
