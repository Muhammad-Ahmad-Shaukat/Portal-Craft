import prisma from "../db.server";
import { PLANS, planFromSubscriptionName, type PlanId } from "../lib/plans";

type AdminGraphql = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

export async function getShop(shop: string) {
  return prisma.shop.upsert({
    where: { shop },
    update: {},
    create: { shop },
  });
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
