import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import { handle, HttpError, requireCustomer } from "../lib/storefront.server";
import { cancelOrder, getCustomerOrder, shapeOrder, updateShippingAddress, type TaxChange } from "../lib/orders.server";
import { hasPlan } from "../lib/plans";

// OPTIONS preflight lands here
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async () => {
    throw new HttpError(405, "Use POST");
  });

/** POST { orderId, action: "cancel" | "address", address? } */
export const action = async ({ request }: ActionFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, shopRow, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "advanced")) throw new HttpError(403, "This feature isn't available.");
    const body = await request.json().catch(() => ({}));
    const orderId = String(body.orderId || "");
    if (!orderId.startsWith("gid://shopify/Order/")) throw new HttpError(400, "Missing order.");

    const raw = await getCustomerOrder(admin, orderId, cid);
    const order = shapeOrder(raw, shopRow);
    let taxChange: TaxChange = null;

    if (body.action === "cancel") {
      if (!order.canCancel) throw new HttpError(400, "Sorry, this order can no longer be cancelled.");
      await cancelOrder(admin, orderId, { restock: shopRow.restockOnCancel, refund: shopRow.refundOnCancel });
    } else if (body.action === "address") {
      if (!order.canEditAddress) throw new HttpError(400, "Sorry, the address can no longer be changed.");
      const a = body.address || {};
      for (const k of ["address1", "city", "zip"]) {
        if (!String(a[k] || "").trim()) throw new HttpError(400, "Please fill in street, city and postcode.");
      }
      taxChange = await updateShippingAddress(admin, raw, {
        firstName: a.firstName?.trim() || undefined,
        lastName: a.lastName?.trim() || undefined,
        address1: String(a.address1).trim(),
        address2: a.address2?.trim() || "",
        city: String(a.city).trim(),
        zip: String(a.zip).trim(),
        phone: a.phone?.trim() || undefined,
      }, shopRow.language || "en");
    } else {
      throw new HttpError(400, "Unknown action.");
    }

    await prisma.orderChange.create({
      data: { shop, customerId: cid, orderId, orderName: order.name, action: body.action },
    });
    // taxChanged lets the customer page explain that the total may change; amounts stay merchant-side.
    return { ok: true, taxChanged: Boolean(taxChange) };
  });
