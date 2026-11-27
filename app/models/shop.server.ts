import prisma from "../db.server";
import { PLANS, planFromSubscriptionName, type PlanId } from "../lib/plans";

type AdminGraphql = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

/** Reads the shop's settings row, creating it the first time. (A plain read is much faster than an upsert.) */
export async function getShop(shop: string) {
  const existing = await prisma.shop.findUnique({ where: { shop } });
  if (existing) return existing;
  return prisma.shop.upsert({ where: { shop }, update: {}, create: { shop } });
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

/**
 * Reads the active subscription created by Shopify Managed Pricing and stores
 * the matching plan id. Called on every admin page load (cheap single query).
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
  await prisma.shop.upsert({
    where: { shop },
    update: { plan },
    create: { shop, plan },
  });
  return plan;
}

export function pageLimit(plan: PlanId) {
  return PLANS[plan].maxPages;
}
