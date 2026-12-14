import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { handle, HttpError, requireCustomer, signInvoice } from "../lib/storefront.server";
import { hasPlan } from "../lib/plans";
import { getInvoiceSettings, listInvoiceRows } from "../lib/invoice-module.server";
import { customerLang } from "../i18n/server";

/**
 * GET /api/invoices?size=10&after=<cursor>&q=<search>
 * Premium invoice table for the logged-in customer: the merchant's columns, one row per order.
 */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, admin, customerId, plan }) => {
    const cid = requireCustomer(customerId);
    if (!hasPlan(plan, "premium")) throw new HttpError(403, "This page isn't available right now.");
    const p = new URL(request.url).searchParams;
    const lang = customerLang(request);
    const settings = await getInvoiceSettings(shop);
    const result = await listInvoiceRows(admin, cid, settings, {
      size: Number(p.get("size")) || 10,
      after: p.get("after") || undefined,
      q: p.get("q") || "",
      lang,
    });
    return {
      ...result,
      rows: result.rows.map((r: { id: string; cells: string[] }) => ({ ...r, invoiceUrl: signInvoice(shop, r.id, cid, undefined, lang) })),
    };
  });

export const action = async ({ request }: ActionFunctionArgs) => loader({ request } as any);
