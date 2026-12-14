import type { LoaderFunctionArgs } from "@remix-run/node";
import { unauthenticated } from "../shopify.server";
import { verifyInvoice } from "../lib/storefront.server";
import { getInvoiceOrder } from "../lib/orders.server";
import { getExternalInvoice } from "../lib/external-orders.server";
import { normalizeLang } from "../i18n/core";
import { customerText, INVOICE_LABELS, PAYMENT_STATUS } from "../i18n/customer";
import prisma from "../db.server";
import { hasPlan, type PlanId } from "../lib/plans";
import { getInvoiceSettings } from "../lib/invoice-module.server";
import { invoiceContext, invoiceDocument, renderInvoiceTemplate } from "../lib/invoice-template.server";
import type { FieldValues } from "../lib/invoice-module";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

function money(m?: { amount: string; currencyCode: string } | null, locale = "en") {
  if (!m) return "";
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: m.currencyCode }).format(Number(m.amount));
  } catch {
    return `${m.amount} ${m.currencyCode}`;
  }
}

function addr(a: any) {
  if (!a) return "—";
  return [a.name, a.company, a.address1, a.address2, [a.city, a.province, a.zip].filter(Boolean).join(", "), a.country]
    .filter(Boolean)
    .map(esc)
    .join("<br>");
}

/** Printable invoice. Opened from the customer account via a signed, expiring link. */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const params = new URL(request.url).searchParams;
  const lang = normalizeLang(params.get("lang"));
  const L = INVOICE_LABELS[lang];
  const m = (x?: { amount: string; currencyCode: string } | null) => money(x, lang);
  const v = verifyInvoice(params);
  if (!v) {
    return new Response(customerText(lang, "This invoice link has expired. Please open it again from your account."), {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const { admin } = await unauthenticated.admin(v.shop);
  // "ext_…" = an order sent through the Orders API (stored by us); otherwise a Shopify order
  const data: any = v.orderId.startsWith("ext_")
    ? await getExternalInvoice(admin, v.shop, v.orderId, v.customerId)
    : await getInvoiceOrder(admin, v.orderId);
  const o = data?.order;
  if (!o || o.customer?.id !== v.customerId) return new Response("Not found", { status: 404 });
  const shop = data.shop;

  // Premium: custom fields on the invoice, and the merchant's own invoice design if switched on
  const shopRow = await prisma.shop.findUnique({ where: { shop: v.shop }, select: { plan: true } });
  const premium = hasPlan((shopRow?.plan ?? "free") as PlanId, "premium");
  const settings = premium ? await getInvoiceSettings(v.shop) : null;
  const values: FieldValues = premium ? ((o.invoiceFields?.jsonValue as FieldValues) ?? {}) : {};
  if (settings?.templateEnabled && settings.template) {
    try {
      const body = await renderInvoiceTemplate(settings.template, invoiceContext(data, settings.fields, values, L as any, lang));
      const doc = invoiceDocument(body, { lang, title: `${L.invoice} ${o.name} – ${shop.name}`, printLabel: L.print });
      return new Response(doc.html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
          "X-Robots-Tag": "noindex",
          "Content-Security-Policy": doc.csp,
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (e) {
      // A broken template must never leave the customer without an invoice: use the standard one
      console.error(`Custom invoice template failed for ${v.shop}`, e);
    }
  }
  const extraFields = (settings?.fields ?? [])
    .filter((f) => values[f.key] !== undefined && values[f.key] !== null && values[f.key] !== "")
    .map((f) => `<div><h3>${esc(f.label)}</h3>${esc(values[f.key])}</div>`)
    .join("");

  const rows = o.lineItems.nodes
    .map(
      (li: any) => `<tr>
        <td>${esc(li.title)}${li.variantTitle ? `<div class="muted">${esc(li.variantTitle)}</div>` : ""}${
          li.sku ? `<div class="muted">${L.sku} ${esc(li.sku)}</div>` : ""
        }</td>
        <td class="num">${li.quantity}</td>
        <td class="num">${m(li.originalUnitPriceSet?.shopMoney)}</td>
        <td class="num">${m(li.discountedTotalSet?.shopMoney)}</td>
      </tr>`,
    )
    .join("");

  const discount = Number(o.totalDiscountsSet?.shopMoney?.amount || 0);
  const taxes = (o.taxLines || [])
    .map(
      (t: any) =>
        `<div><span>${esc(t.title)} (${(Number(t.rate) * 100).toFixed(2).replace(/\.00$/, "")}%)</span><span>${m(t.priceSet?.shopMoney)}</span></div>`,
    )
    .join("");

  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${L.invoice} ${esc(o.name)} – ${esc(shop.name)}</title>
<style>
  :root{--ink:#1a1a1a;--muted:#6b6b6b;--line:#e3e3e3;--accent:#111}
  *{box-sizing:border-box} body{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--ink);margin:0;background:#f6f6f7}
  .sheet{max-width:820px;margin:24px auto;background:#fff;padding:48px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
  header{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;border-bottom:2px solid var(--accent);padding-bottom:20px;margin-bottom:24px}
  h1{margin:0;font-size:28px;letter-spacing:-.02em} .muted{color:var(--muted);font-size:12px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px;margin-bottom:28px}
  h3{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:0 0 6px}
  table{width:100%;border-collapse:collapse} th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);border-bottom:1px solid var(--line);padding:8px 6px}
  td{border-bottom:1px solid var(--line);padding:10px 6px;vertical-align:top} .num{text-align:right;white-space:nowrap}
  .totals{margin-left:auto;margin-top:16px;width:min(320px,100%)} .totals div{display:flex;justify-content:space-between;padding:4px 0}
  .totals .grand{border-top:2px solid var(--accent);margin-top:6px;padding-top:10px;font-weight:700;font-size:16px}
  .actions{max-width:820px;margin:16px auto 0;display:flex;justify-content:flex-end;padding:0 8px}
  button{background:var(--accent);color:#fff;border:0;border-radius:8px;padding:10px 18px;font-size:14px;cursor:pointer}
  @media print{body{background:#fff}.sheet{box-shadow:none;margin:0;padding:0}.actions{display:none}}
  @media (max-width:600px){.sheet{padding:24px;margin:0;border-radius:0}}
</style></head><body>
<div class="actions"><button onclick="window.print()">${L.print}</button></div>
<main class="sheet">
  <header>
    <div><h1>${L.invoice}</h1><div class="muted">${L.order} ${esc(o.name)}</div></div>
    <div style="text-align:right"><strong>${esc(shop.name)}</strong><div class="muted">${addr(shop.billingAddress)}</div><div class="muted">${esc(shop.email)}</div></div>
  </header>
  <section class="grid">
    <div><h3>${L.date}</h3>${esc(new Date(o.processedAt).toLocaleDateString(lang, { dateStyle: "long" }))}</div>
    <div><h3>${L.billTo}</h3>${addr(o.billingAddress)}</div>
    <div><h3>${L.shipTo}</h3>${addr(o.shippingAddress)}</div>
    ${o.poNumber ? `<div><h3>${L.po}</h3>${esc(o.poNumber)}</div>` : ""}
    ${extraFields}
    <div><h3>${L.payment}</h3>${esc(PAYMENT_STATUS[lang][o.displayFinancialStatus] ?? String(o.displayFinancialStatus || "").replace(/_/g, " ").toLowerCase())}</div>
  </section>
  <table><thead><tr><th>${L.item}</th><th class="num">${L.qty}</th><th class="num">${L.price}</th><th class="num">${L.total}</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="totals">
    <div><span>${L.subtotal}</span><span>${m(o.subtotalPriceSet?.shopMoney)}</span></div>
    ${discount > 0 ? `<div><span>${L.discounts}</span><span>−${m(o.totalDiscountsSet.shopMoney)}</span></div>` : ""}
    <div><span>${L.shipping}</span><span>${m(o.totalShippingPriceSet?.shopMoney)}</span></div>
    ${taxes}
    <div class="grand"><span>${L.total}</span><span>${m(o.totalPriceSet?.shopMoney)}</span></div>
  </div>
  <p class="muted" style="margin-top:40px">${L.thanks}</p>
</main></body></html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
};
