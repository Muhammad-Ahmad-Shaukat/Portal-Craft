import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { planFromSubscriptionName } from "../lib/plans";

/** Keeps the stored plan in sync when a merchant changes plan through Managed Pricing. */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, payload } = await authenticate.webhook(request);
  const sub = (payload as any)?.app_subscription;
  const status = String(sub?.status || "").toUpperCase();
  const plan = status === "ACTIVE" ? planFromSubscriptionName(sub?.name) : "free";
  await db.shop.upsert({ where: { shop }, update: { plan }, create: { shop, plan } });
  return new Response();
};
