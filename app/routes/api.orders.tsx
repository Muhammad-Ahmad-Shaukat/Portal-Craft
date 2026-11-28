import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { handle, requireCustomer, signInvoice } from "../lib/storefront.server";
import { listCustomerOrders } from "../lib/orders.server";
import { customerLang } from "../i18n/server";

/** Recent orders for tracking / invoices / order-change blocks. ?count=5 */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, shopRow }) => {
    const cid = requireCustomer(customerId);
    const count = Number(new URL(request.url).searchParams.get("count") || 10);
    const orders = await listCustomerOrders(admin, cid, count, shopRow);
    return {
      windowMinutes: shopRow.orderEditWindowMinutes,
      refundOnCancel: shopRow.refundOnCancel,
      orders: orders.map((o: any) => ({ ...o, invoiceUrl: signInvoice(shop, o.id, cid, undefined, customerLang(request)) })),
    };
  });

export const action = async ({ request }: ActionFunctionArgs) => loader({ request } as any);
