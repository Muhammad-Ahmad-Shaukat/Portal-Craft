import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import {
  handle,
  HttpError,
  requireCustomer,
  signInvoice,
} from "../lib/storefront.server";
import { hasPlan } from "../lib/plans";
import {
  getInvoiceSettings,
  listInvoiceRows,
} from "../lib/invoice-module.server";
import { usesOrdersApi, usesShopifyOrders } from "../lib/external-orders";
import {
  listExternalRows,
  listMergedRows,
} from "../lib/external-orders.server";
import { customerLang } from "../i18n/server";

/**
 * GET /api/invoices?size=10&after=<cursor>&q=<search>
 * Premium invoice table for the logged-in customer: the merchant's columns, one row per order.
 */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "premium"))
      throw new HttpError(403, "This page isn't available right now.");
    const p = new URL(request.url).searchParams;
    const lang = customerLang(request);
    const settings = await getInvoiceSettings(shop);
    const opts = {
      size: Number(p.get("size")) || 10,
      after: p.get("after") || undefined,
      q: p.get("q") || "",
      lang,
    };
    // Shopify orders (option 1), orders sent through the Orders API (options 2 and 3), or both together
    const shopifyOn = usesShopifyOrders(settings.orderSource);
    const apiOn = usesOrdersApi(settings.orderSource);
    const result =
      shopifyOn && apiOn
        ? await listMergedRows(admin, shop, cid, settings, opts)
        : apiOn
          ? await listExternalRows(admin, shop, cid, settings, opts)
          : await listInvoiceRows(admin, cid, settings, opts);
    return {
      ...result,
      // Only id + cells go to the browser (no internal paging details)
      rows: result.rows.map((r: { id: string; cells: string[] }) => ({
        id: r.id,
        cells: r.cells,
        invoiceUrl: signInvoice(shop, r.id, cid, undefined, lang),
      })),
    };
  });

export const action = async ({ request }: ActionFunctionArgs) =>
  loader({ request } as any);
