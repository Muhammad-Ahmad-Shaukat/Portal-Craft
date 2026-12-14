import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { cleanupJobs, processDueJobs } from "../lib/order-queue.server";
import { trimDeliveries } from "../lib/order-webhook.server";
import prisma from "../db.server";
import { cleanupUsage } from "../lib/api-auth.server";

// Give the queue worker up to a minute per run
export const config = { maxDuration: 60 };

/**
 * GET /api/cron/order-webhooks: run every 5 minutes by Vercel Cron (see vercel.json).
 * Sends queued order webhooks that are due (retries, and any left behind), then tidies up.
 * Protected by CRON_SECRET, like /api/cron/keepalive.
 */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const noStore = { "Cache-Control": "no-store" };
  try {
    const result = await processDueJobs(45_000);
    const cleaned = await cleanupJobs();
    // Keep each store's delivery log short
    const shops = await prisma.webhookDelivery.groupBy({ by: ["shop"], _count: { _all: true }, having: { shop: { _count: { gt: 200 } } } });
    await Promise.all(shops.map((s) => trimDeliveries(s.shop)));
    // Old API call counters (rate limits)
    await cleanupUsage();
    if (result.sent || result.failed) console.log("Order webhook queue run", result);
    return json({ ok: true, ...result, ...cleaned }, { headers: noStore });
  } catch (e) {
    console.error("Order webhook queue run failed", e);
    return json({ ok: false }, { status: 500, headers: noStore });
  }
};
