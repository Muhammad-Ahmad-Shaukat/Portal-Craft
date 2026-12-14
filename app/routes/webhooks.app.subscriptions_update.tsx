import type { ActionFunctionArgs } from "@remix-run/node";
import { verifyWebhook } from "../lib/webhook.server";
import db from "../db.server";
import { planFromSubscriptionName } from "../lib/plans";
import { ensureShop } from "../models/shop.server";

/**
 * Keeps the stored plan in sync when a merchant changes plan through Managed Pricing.
 *
 * Switching plans sends two webhooks: the new subscription becomes ACTIVE and the old one is
 * CANCELLED, in no guaranteed order. A non-active webhook therefore only drops the store to
 * Basic when it is about the plan the store is currently on; otherwise "Pro cancelled" arriving
 * after "Premium active" would wrongly undo the upgrade.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, payload } = await verifyWebhook(request);
  const sub = (payload as any)?.app_subscription;
  const status = String(sub?.status || "").toUpperCase();
  const subPlan = planFromSubscriptionName(sub?.name);
  await ensureShop(shop); // race-safe create (may arrive while the app first loads)

  if (status === "ACTIVE") {
    await db.shop.update({ where: { shop }, data: { plan: subPlan } });
  } else {
    // Only downgrade if this cancelled/expired/declined subscription is the one we have stored
    await db.shop.updateMany({ where: { shop, plan: subPlan }, data: { plan: "free" } });
  }
  return new Response();
};
