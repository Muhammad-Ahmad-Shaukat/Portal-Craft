import { Prisma } from "@prisma/client";
import prisma from "../db.server";
import { hasPlan, type PlanId } from "./plans";
import { deliverOrderWebhook } from "./order-webhook.server";

/**
 * Durable queue for Premium "Order webhooks".
 *
 *  1. Shopify's orders/create webhook → the order is saved as a "pending" job (enqueueOrder).
 *     Only then do we answer Shopify 200; if saving fails we answer 500 and Shopify retries,
 *     so an order is never dropped on our side.
 *  2. The job is sent straight away (processJob, run after the reply via waitUntil).
 *  3. A failed send is retried later with growing gaps (RETRY_MINUTES). The cron
 *     /api/cron/order-webhooks runs every 5 minutes and sends everything that is due, and also
 *     picks up jobs whose sender crashed mid-way (stuck in "processing").
 *  4. After MAX_ATTEMPTS the job is "failed". The merchant sees it in the app and can retry it.
 *
 * Jobs are claimed with FOR UPDATE SKIP LOCKED, so two workers running at the same time never
 * send the same job twice. Order contents are deleted once delivered.
 */

/** Wait before try 2, 3, 4… (minutes). With the 5-minute cron, short waits round up to ~5 min.
 * Adds up to about 2 days of retrying. */
const RETRY_MINUTES = [1, 5, 15, 30, 60, 120, 240, 480, 720, 1440];
export const MAX_ATTEMPTS = RETRY_MINUTES.length + 1;
/** A job "processing" for longer than this was left behind by a crashed worker; take it again. */
const STALE_LOCK_MINUTES = 3;
/** How many calls we make at the same time (keeps a burst of orders from flooding one server). */
const CONCURRENCY = 5;

export type EnqueueResult = "queued" | "duplicate" | "not_needed";

/** Saves a new order to the queue if this store has order webhooks switched on. */
export async function enqueueOrder(shop: string, eventId: string, order: any): Promise<{ result: EnqueueResult; jobId?: string }> {
  const s = await prisma.shop.findUnique({
    where: { shop },
    select: { plan: true, orderWebhookEnabled: true, orderWebhookUrl: true, orderWebhookSecret: true },
  });
  if (!s || !s.orderWebhookEnabled || !s.orderWebhookUrl || !s.orderWebhookSecret) return { result: "not_needed" };
  if (!hasPlan(s.plan as PlanId, "premium")) return { result: "not_needed" };

  try {
    const job = await prisma.orderWebhookJob.create({
      data: {
        shop,
        eventId,
        orderId: order?.admin_graphql_api_id ?? (order?.id ? `gid://shopify/Order/${order.id}` : null),
        orderName: order?.name ?? null,
        payload: order ?? {},
      },
      select: { id: true },
    });
    return { result: "queued", jobId: job.id };
  } catch (e: any) {
    if (e?.code === "P2002") return { result: "duplicate" }; // Shopify sent this event before
    throw e;
  }
}

/** Atomically takes due jobs (or one specific job) so no other worker can send them too. */
async function claim(limit: number, jobId?: string): Promise<string[]> {
  const rows = jobId
    ? await prisma.$queryRaw<{ id: string }[]>`
        UPDATE "OrderWebhookJob"
        SET "status" = 'processing', "lockedAt" = NOW(), "attempts" = "attempts" + 1, "updatedAt" = NOW()
        WHERE "id" = ${jobId} AND "status" = 'pending'
        RETURNING "id"`
    : await prisma.$queryRaw<{ id: string }[]>`
        UPDATE "OrderWebhookJob"
        SET "status" = 'processing', "lockedAt" = NOW(), "attempts" = "attempts" + 1, "updatedAt" = NOW()
        WHERE "id" IN (
          SELECT "id" FROM "OrderWebhookJob"
          WHERE ("status" = 'pending' AND "nextAttemptAt" <= NOW())
             OR ("status" = 'processing' AND "lockedAt" < NOW() - (${STALE_LOCK_MINUTES} * INTERVAL '1 minute'))
          ORDER BY "createdAt"
          LIMIT ${limit}
          FOR UPDATE SKIP LOCKED
        )
        RETURNING "id"`;
  return rows.map((r) => r.id);
}

/** Sends one claimed job and records the outcome. Never throws. */
async function send(jobId: string): Promise<boolean> {
  try {
    const job = await prisma.orderWebhookJob.findUnique({ where: { id: jobId } });
    if (!job || job.status !== "processing") return false;

    const s = await prisma.shop.findUnique({
      where: { shop: job.shop },
      select: { plan: true, orderWebhookEnabled: true, orderWebhookUrl: true, orderWebhookSecret: true },
    });
    // Switched off, URL removed or plan downgraded since the order came in: don't send
    if (!s || !s.orderWebhookEnabled || !s.orderWebhookUrl || !s.orderWebhookSecret || !hasPlan(s.plan as PlanId, "premium")) {
      await prisma.orderWebhookJob.update({
        where: { id: jobId },
        data: { status: "skipped", payload: Prisma.DbNull, lockedAt: null, lastError: "disabled" },
      });
      return false;
    }

    const r = await deliverOrderWebhook({
      shop: job.shop,
      url: s.orderWebhookUrl,
      secret: s.orderWebhookSecret,
      topic: "orders/create",
      order: job.payload,
      eventId: job.eventId,
      orderId: job.orderId,
      orderName: job.orderName,
      jobId: job.id,
      attempt: job.attempts,
    });

    if (r.ok) {
      await prisma.$executeRaw`
        UPDATE "OrderWebhookJob"
        SET "status" = 'delivered', "payload" = NULL, "lockedAt" = NULL, "deliveredAt" = NOW(),
            "lastError" = NULL, "lastStatus" = ${r.status}, "updatedAt" = NOW()
        WHERE "id" = ${jobId}`;
      return true;
    }

    const giveUp = job.attempts >= MAX_ATTEMPTS;
    const waitMin = RETRY_MINUTES[Math.min(job.attempts - 1, RETRY_MINUTES.length - 1)];
    await prisma.orderWebhookJob.update({
      where: { id: jobId },
      data: {
        status: giveUp ? "failed" : "pending",
        lockedAt: null,
        lastError: r.error,
        lastStatus: r.status,
        nextAttemptAt: new Date(Date.now() + waitMin * 60_000),
      },
    });
    return false;
  } catch (e) {
    // Leave it "processing": the next cron run sees the old lock and takes it again
    console.error(`Order webhook job ${jobId} crashed`, e);
    return false;
  }
}

/** Sends one specific job right away (used right after an order comes in, and for Retry). */
export async function processJob(jobId: string) {
  const [id] = await claim(1, jobId);
  if (id) await send(id);
}

/** Sends everything that is due, in batches, until done or out of time. */
export async function processDueJobs(budgetMs = 45_000) {
  const started = Date.now();
  let sent = 0;
  let failed = 0;
  while (Date.now() - started < budgetMs) {
    const ids = await claim(CONCURRENCY * 4);
    if (!ids.length) break;
    for (let i = 0; i < ids.length; i += CONCURRENCY) {
      const results = await Promise.all(ids.slice(i, i + CONCURRENCY).map(send));
      for (const ok of results) ok ? sent++ : failed++;
      // Out of time: unsent claimed jobs are picked up as stale by the next run
      if (Date.now() - started >= budgetMs) break;
    }
  }
  return { sent, failed, ms: Date.now() - started };
}

/** Puts failed jobs back in the queue (merchant clicked Retry). */
export async function retryFailed(shop: string, jobId?: string) {
  const res = await prisma.orderWebhookJob.updateMany({
    where: { shop, status: "failed", ...(jobId ? { id: jobId } : {}) },
    data: { status: "pending", attempts: 0, nextAttemptAt: new Date(), lastError: null },
  });
  return res.count;
}

/** Housekeeping, run by the cron: drop old finished jobs so order data isn't kept around. */
export async function cleanupJobs() {
  const day = 24 * 60 * 60_000;
  const [done, failed] = await Promise.all([
    prisma.orderWebhookJob.deleteMany({
      where: { status: { in: ["delivered", "skipped"] }, updatedAt: { lt: new Date(Date.now() - 7 * day) } },
    }),
    prisma.orderWebhookJob.deleteMany({ where: { status: "failed", updatedAt: { lt: new Date(Date.now() - 14 * day) } } }),
  ]);
  return { removed: done.count + failed.count };
}
