import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { handle, HttpError, requireCustomer } from "../lib/storefront.server";
import { getCustomerOrder, shapeOrder } from "../lib/orders.server";
import { hasPlan } from "../lib/plans";

/** GET ?orderId=gid://shopify/Order/123 -> can this customer still change this order? */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ admin, customerId, shopRow, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced")) return { eligible: false };
    const orderId = new URL(request.url).searchParams.get("orderId") || "";
    if (!orderId.startsWith("gid://shopify/Order/")) throw new HttpError(400, "Missing order.");
    const order = shapeOrder(await getCustomerOrder(admin, orderId, cid), shopRow);
    return {
      eligible: order.canCancel || order.canEditAddress,
      refundOnCancel: shopRow.refundOnCancel,
      order: {
        id: order.id,
        name: order.name,
        total: order.total,
        canCancel: order.canCancel,
        canEditAddress: order.canEditAddress,
        editableUntil: order.editableUntil,
        shippingAddress: order.shippingAddress,
      },
    };
  });

export const action = async ({ request }: ActionFunctionArgs) => loader({ request } as any);
