import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { toProductGid, toggleWishlist, wishlistIds } from "../lib/wishlist.server";
import { hasPlan, type PlanId } from "../lib/plans";

/**
 * App proxy: https://{store}/apps/account-extras/wishlist
 * Used by the "Wishlist button" theme block. Shopify signs the request and adds logged_in_customer_id.
 */
async function ctx(request: Request) {
  const { session } = await authenticate.public.appProxy(request);
  const url = new URL(request.url);
  const shop = session?.shop || url.searchParams.get("shop") || "";
  const raw = url.searchParams.get("logged_in_customer_id");
  const customerId = raw ? `gid://shopify/Customer/${raw}` : null;
  const shopRow = shop ? await prisma.shop.findUnique({ where: { shop } }) : null;
  const enabled = hasPlan((shopRow?.plan || "free") as PlanId, "advanced");
  return { shop, customerId, enabled };
}

const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, customerId, enabled } = await ctx(request);
  if (!enabled) return json({ enabled: false, ids: [] });
  if (!customerId) return json({ enabled: true, loggedIn: false, ids: [] });
  return json({ enabled: true, loggedIn: true, ids: await wishlistIds(shop, customerId) });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, customerId, enabled } = await ctx(request);
  if (!enabled) return json({ error: "Wishlist is not enabled" }, 403);
  if (!customerId) return json({ error: "login_required" }, 401);
  const form = await request.formData().catch(() => null);
  const productId = form?.get("productId");
  if (!productId) return json({ error: "Missing product" }, 400);
  const saved = await toggleWishlist(shop, customerId, toProductGid(String(productId)));
  return json({ saved });
};
