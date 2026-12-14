import prisma from "../db.server";
import { PLANS, planFromSubscriptionName, type PlanId } from "../lib/plans";

type AdminGraphql = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

/**
 * Creates the shop's settings row if it doesn't exist yet. Safe to call many times at once:
 * on first install several loaders run in parallel, and two plain upserts racing for the same
 * new row can fail with a unique-key error (P2002), which showed as "Application Error" until reload.
 * `skipDuplicates` makes the insert "ON CONFLICT DO NOTHING", so the loser just carries on.
 */
export async function ensureShop(shop: string) {
  await prisma.shop.createMany({ data: [{ shop }], skipDuplicates: true });
}

/** Reads the shop's settings row, creating it the first time. (A plain read is much faster than an upsert.) */
export async function getShop(shop: string) {
  const existing = await prisma.shop.findUnique({ where: { shop } });
  if (existing) return existing;
  await ensureShop(shop);
  return prisma.shop.findUniqueOrThrow({ where: { shop } });
}

// Short in-memory cache for the customer-facing API (each server instance keeps its own copy).
// Admin screens always read fresh data, so merchants see their changes immediately.
const shopCache = new Map<string, { at: number; row: Awaited<ReturnType<typeof getShop>> }>();
const SHOP_TTL_MS = 30_000;

export async function getShopCached(shop: string) {
  const hit = shopCache.get(shop);
  if (hit && Date.now() - hit.at < SHOP_TTL_MS) return hit.row;
  const row = await getShop(shop);
  shopCache.set(shop, { at: Date.now(), row });
  return row;
}

// Speed: ask Shopify for the plan at most once every 10 minutes per store (per server instance).
// Plan changes still arrive instantly through the app_subscriptions/update webhook.
const lastPlanSync = new Map<string, number>();
const PLAN_SYNC_EVERY_MS = 10 * 60_000;

// A sync that is still running, so a screen loading at the same time waits for it instead of
// reading the old plan (Remix runs the layout and screen loaders in parallel).
const planSyncInFlight = new Map<string, Promise<unknown>>();

export async function syncPlanThrottled(admin: AdminGraphql, shop: string): Promise<void> {
  const running = planSyncInFlight.get(shop);
  if (running) {
    await running;
    return;
  }
  const last = lastPlanSync.get(shop) ?? 0;
  if (Date.now() - last < PLAN_SYNC_EVERY_MS) return;
  lastPlanSync.set(shop, Date.now());
  const p = syncPlan(admin, shop).finally(() => planSyncInFlight.delete(shop));
  planSyncInFlight.set(shop, p);
  await p;
}

/**
 * Reads the active subscription created by Shopify Managed Pricing and stores
 * the matching plan id.
 */
export async function syncPlan(admin: AdminGraphql, shop: string): Promise<PlanId> {
  let plan: PlanId = "free";
  try {
    const res = await admin.graphql(
      `#graphql
      query ActiveSubscriptions {
        currentAppInstallation {
          activeSubscriptions { name status }
        }
      }`,
    );
    const json: any = await res.json();
    const subs: { name: string; status: string }[] =
      json?.data?.currentAppInstallation?.activeSubscriptions ?? [];
    const active = subs.find((s) => s.status === "ACTIVE");
    plan = planFromSubscriptionName(active?.name);
  } catch (e) {
    console.error("syncPlan failed, keeping stored plan", e);
    const existing = await getShop(shop);
    return existing.plan as PlanId;
  }
  await ensureShop(shop);
  await prisma.shop.update({ where: { shop }, data: { plan } });
  lastPlanSync.set(shop, Date.now());
  return plan;
}

export function pageLimit(plan: PlanId) {
  return PLANS[plan].maxPages;
}
