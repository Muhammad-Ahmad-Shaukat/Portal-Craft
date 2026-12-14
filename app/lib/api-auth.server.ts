import { unauthenticated } from "../shopify.server";
import prisma from "../db.server";
import { hasPlan, type PlanId } from "./plans";
import { shopForApiKey } from "./invoice-module.server";
import { API_LIMITS } from "./external-orders";
import {
  ApiError,
  secondsToMidnightUtc,
  secondsToNextMinute,
} from "./api-errors.server";

/** "https://Shop.myshopify.com/" → "shop.myshopify.com"; anything that isn't a myshopify domain → "" */
export function normalizeShop(v: string | null) {
  const d = (v || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(d) ? d : "";
}

const minuteWindow = (d = new Date()) => `m:${d.toISOString().slice(0, 16)}`;
const dayWindow = (d = new Date()) => `d:${d.toISOString().slice(0, 10)}`;

/** Adds `by` to a store's counter for a time window and returns the new total (atomic, shared by all servers). */
async function bump(shop: string, window: string, by: number) {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "ApiUsage" ("shop", "window", "count") VALUES (${shop}, ${window}, ${by})
    ON CONFLICT ("shop", "window") DO UPDATE SET "count" = "ApiUsage"."count" + ${by}
    RETURNING "count"`;
  return Number(rows[0]?.count ?? 0);
}

/**
 * Counts orders against the store's daily limit. Throws a 429 reply (and counts nothing)
 * if they would go over it. Returns today's new total.
 */
export async function chargeOrders(shop: string, orders: number) {
  const today = await bump(shop, dayWindow(), orders);
  if (today > API_LIMITS.ordersPerDay) {
    await bump(shop, dayWindow(), -orders); // these won't be saved, so don't count them
    throw new ApiError(
      429,
      "daily_limit_reached",
      `Daily limit reached: max ${API_LIMITS.ordersPerDay} orders a day. It resets at midnight UTC.`,
      { headers: { "Retry-After": String(secondsToMidnightUtc()) } },
    );
  }
  return today;
}

/** Gives back orders that were counted but not saved (e.g. the save failed) */
export async function refundOrders(shop: string, orders: number) {
  if (orders > 0) await bump(shop, dayWindow(), -orders).catch(() => undefined);
}

const hourWindow = (d = new Date()) => d.toISOString().slice(0, 13);

/**
 * Counts one action by one customer this hour (e.g. saving their profile) and says whether
 * they're still within `max`. Counters are cleaned up by the cron job.
 */
export async function customerHourlyCount(
  shop: string,
  what: string,
  customerId: string,
  max: number,
) {
  const n = await bump(
    shop,
    `h:${what}:${customerId.replace(/\D/g, "")}:${hourWindow()}`,
    1,
  );
  return n <= max;
}

/** Today's usage for the admin screen */
export async function usageToday(shop: string) {
  const row = await prisma.apiUsage.findUnique({
    where: { shop_window: { shop, window: dayWindow() } },
  });
  return row?.count ?? 0;
}

/** Removes counters older than two days (called by the cron job) */
export async function cleanupUsage() {
  const keep = [dayWindow(), dayWindow(new Date(Date.now() - 86_400_000))];
  const cutoffMinute = minuteWindow(new Date(Date.now() - 10 * 60_000));
  const res = await prisma.apiUsage.deleteMany({
    where: {
      OR: [
        { window: { startsWith: "d:", notIn: keep } },
        { window: { startsWith: "m:", lt: cutoffMinute } },
        // Per-customer hourly counters: drop everything not from this hour
        {
          AND: [
            { window: { startsWith: "h:" } },
            { NOT: { window: { endsWith: `:${hourWindow()}` } } },
          ],
        },
      ],
    },
  });
  return res.count;
}

/**
 * Checks the API key, the store header and the plan, then counts the call.
 * `orders` is how many orders this request sends (they count towards the daily limit).
 * Throws a ready JSON Response when the call isn't allowed.
 */
export async function authenticateApi(
  request: Request,
  opts: { orders?: number } = {},
) {
  // (Orders API passes no `orders` here: it charges with chargeOrders() once the orders pass their checks)
  const auth = (request.headers.get("authorization") || "").trim();
  if (!auth)
    throw new ApiError(
      401,
      "missing_api_key",
      "Missing API key. Send it as: Authorization: Bearer acik_...",
    );
  const key = auth.replace(/^Bearer\s+/i, "").trim();
  const found = /^acik_[A-Za-z0-9]{16,128}$/.test(key)
    ? await shopForApiKey(key)
    : null;
  if (!found)
    throw new ApiError(
      401,
      "invalid_api_key",
      "Invalid API key. Copy it again from Invoice module in the app, or create a new one there.",
    );

  // The store must be named too, and must be the store the key belongs to: a key can never act on another store
  const shopHeader = normalizeShop(request.headers.get("x-shop-domain"));
  if (!shopHeader)
    throw new ApiError(
      400,
      "missing_shop",
      "Missing store. Send it as: X-Shop-Domain: your-store.myshopify.com",
    );
  if (shopHeader !== found.shop)
    throw new ApiError(
      401,
      "shop_mismatch",
      "This API key doesn't belong to that store.",
    );

  const shopRow = await prisma.shop.findUnique({
    where: { shop: found.shop },
    select: { plan: true },
  });
  if (!shopRow || !hasPlan(shopRow.plan as PlanId, "premium"))
    throw new ApiError(
      403,
      "plan_required",
      "This API needs the Premium plan. Upgrade under Plans in the app.",
    );

  const perMinute = await bump(found.shop, minuteWindow(), 1);
  const limitHeaders = {
    "X-RateLimit-Limit-Minute": String(API_LIMITS.requestsPerMinute),
    "X-RateLimit-Remaining-Minute": String(
      Math.max(0, API_LIMITS.requestsPerMinute - perMinute),
    ),
  };
  if (perMinute > API_LIMITS.requestsPerMinute) {
    throw new ApiError(
      429,
      "rate_limited",
      `Too many requests: max ${API_LIMITS.requestsPerMinute} a minute. Wait for the number of seconds in Retry-After.`,
      {
        headers: {
          ...limitHeaders,
          "Retry-After": String(secondsToNextMinute()),
        },
      },
    );
  }
  const today = opts.orders
    ? await chargeOrders(found.shop, opts.orders)
    : await usageToday(found.shop);

  let admin: Awaited<ReturnType<typeof unauthenticated.admin>>["admin"];
  try {
    ({ admin } = await unauthenticated.admin(found.shop));
  } catch {
    throw new ApiError(
      403,
      "store_not_connected",
      "AccountCraft isn't connected to this store any more. Open the app from the Shopify admin to reconnect it.",
    );
  }
  return {
    shop: found.shop,
    fields: found.fields,
    admin,
    headers: {
      ...limitHeaders,
      "X-Orders-Limit-Day": String(API_LIMITS.ordersPerDay),
      "X-Orders-Remaining-Day": String(
        Math.max(0, API_LIMITS.ordersPerDay - today),
      ),
    },
  };
}
