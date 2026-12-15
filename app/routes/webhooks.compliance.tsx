import type { ActionFunctionArgs } from "@remix-run/node";
import { verifyWebhook } from "../lib/webhook.server";
import db from "../db.server";

/** Mandatory GDPR webhooks: customers/data_request, customers/redact, shop/redact */
// Signature check only (no session load): shop/redact arrives after uninstall, when the token can no longer be refreshed.
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await verifyWebhook(request);
  const p = payload as any;

  switch (topic) {
    case "CUSTOMERS_DATA_REQUEST":
      // We store wishlist items, support requests and (invoice module) orders the merchant sent through
      // the Orders API, which the merchant can read back with GET /api/v1/orders. Nothing to send
      // automatically; log for the merchant's records.
      console.log(`Data request for customer ${p?.customer?.id} on ${shop}`);
      break;
    case "CUSTOMERS_REDACT": {
      const customerId = `gid://shopify/Customer/${p?.customer?.id}`;
      await db.wishlistItem.deleteMany({ where: { shop, customerId } });
      await db.supportRequest.deleteMany({ where: { shop, customerId } });
      await db.orderChange.deleteMany({ where: { shop, customerId } });
      // Account deletion requests: Shopify has now erased the customer, so the request is done
      await db.accountDeletion.deleteMany({ where: { shop, customerId } });
      // Profile field answers live on the customer in Shopify (app metafields), so Shopify removes them with the customer.
      // Orders the merchant sent through the Orders API for this customer
      const email = typeof p?.customer?.email === "string" ? p.customer.email.toLowerCase() : null;
      await db.externalOrder.deleteMany({ where: { shop, OR: [{ customerId }, ...(email ? [{ customerEmail: email }] : [])] } });
      // Order webhook log rows hold only the order id/number, but remove them for the customer's orders too
      const orderIds: string[] = (p?.orders_to_redact ?? []).map((id: number | string) => `gid://shopify/Order/${id}`);
      if (orderIds.length) {
        await db.webhookDelivery.deleteMany({ where: { shop, orderId: { in: orderIds } } });
        await db.orderWebhookJob.deleteMany({ where: { shop, orderId: { in: orderIds } } });
      }
      break;
    }
    case "SHOP_REDACT":
      await Promise.all([
        db.page.deleteMany({ where: { shop } }),
        db.deal.deleteMany({ where: { shop } }),
        db.wishlistItem.deleteMany({ where: { shop } }),
        db.supportRequest.deleteMany({ where: { shop } }),
        db.orderChange.deleteMany({ where: { shop } }),
        db.webhookDelivery.deleteMany({ where: { shop } }),
        db.orderWebhookJob.deleteMany({ where: { shop } }),
        db.invoiceSettings.deleteMany({ where: { shop } }),
        db.externalOrder.deleteMany({ where: { shop } }),
        db.apiUsage.deleteMany({ where: { shop } }),
        db.profileSettings.deleteMany({ where: { shop } }),
        db.accountDeletionSettings.deleteMany({ where: { shop } }),
        db.accountDeletion.deleteMany({ where: { shop } }),
        db.session.deleteMany({ where: { shop } }),
        db.shop.deleteMany({ where: { shop } }),
      ]);
      break;
  }
  return new Response();
};
