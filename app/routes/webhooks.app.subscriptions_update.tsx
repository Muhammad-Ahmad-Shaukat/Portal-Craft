import type { ActionFunctionArgs } from "@remix-run/node";
import { verifyWebhook } from "../lib/webhook.server";
import db from "../db.server";
import { planFromSubscriptionName } from "../lib/plans";
import { ensureShop } from "../models/shop.server";

/** Keeps the stored plan in sync when a merchant changes plan through Managed Pricing. */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, payload } = await verifyWebhook(request);
  const sub = (payload as any)?.app_subscription;
  const status = String(sub?.status || "").toUpperCase();
  const plan = status === "ACTIVE" ? planFromSubscriptionName(sub?.name) : "free";
  await ensureShop(shop); // race-safe create (may arrive while the app first loads)
  await db.shop.update({ where: { shop }, data: { plan } });
  return new Response();
};
