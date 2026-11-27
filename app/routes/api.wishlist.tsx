import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { handle, HttpError, requireCustomer } from "../lib/storefront.server";
import { toProductGid, toggleWishlist, wishlistIds, wishlistProducts } from "../lib/wishlist.server";
import { hasPlan } from "../lib/plans";

export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced")) throw new HttpError(403, "Wishlist isn't available.");
    const ids = await wishlistIds(shop, cid);
    const products = await wishlistProducts(admin, ids);
    return { products, shopUrl: `https://${shop}` };
  });

/** POST { productId, add?: boolean } */
export const action = async ({ request }: ActionFunctionArgs) =>
  handle(request, async ({ shop, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced")) throw new HttpError(403, "Wishlist isn't available.");
    const body = await request.json().catch(() => ({}));
    if (!body.productId) throw new HttpError(400, "Missing product.");
    const saved = await toggleWishlist(shop, cid, toProductGid(body.productId), body.add);
    return { saved };
  });
