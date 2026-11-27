import type { LoaderFunctionArgs } from "@remix-run/node";
import { unauthenticated } from "../shopify.server";
import { verifyInvoice } from "../lib/storefront.server";
import { getInvoiceOrder } from "../lib/orders.server";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

function money(m?: { amount: string; currencyCode: string } | null) {
  if (!m) return "";
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: m.currencyCode }).format(Number(m.amount));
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
  const v = verifyInvoice(params);
  if (!v) {
    return new Response("This invoice link has expired. Please open it again from your account.", { status: 403 });
  }

  const { admin } = await unauthenticated.admin(v.shop);
  const data: any = await getInvoiceOrder(admin, v.orderId);
  const o = data?.order;
  if (!o || o.customer?.id !== v.customerId) return new Response("Not found", { status: 404 });
  const shop = data.shop;

  const rows = o.lineItems.nodes
    .map(
      (li: any) => `<tr>
        <td>${esc(li.title)}${li.variantTitle ? `<div class="muted">${esc(li.variantTitle)}</div>` : ""}${
          li.sku ? `<div class="muted">SKU ${esc(li.sku)}</div>` : ""
        }</td>
        <td class="num">${li.quantity}</td>
        <td class="num">${money(li.originalUnitPriceSet?.shopMoney)}</td>
        <td class="num">${money(li.discountedTotalSet?.shopMoney)}</td>
      </tr>`,
    )
    .join("");

  const discount = Number(o.totalDiscountsSet?.shopMoney?.amount || 0);
  const taxes = (o.taxLines || [])
    .map(
      (t: any) =>
        `<div><span>${esc(t.title)} (${(Number(t.rate) * 100).toFixed(2).replace(/\.00$/, "")}%)</span><span>${money(
          t.priceSet?.shopMoney,
        )}</span></div>`,
    )
    .join("");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Invoice ${esc(o.name)} – ${esc(shop.name)}</title>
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
<div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div>
<main class="sheet">
  <header>
    <div><h1>Invoice</h1><div class="muted">Order ${esc(o.name)}</div></div>
    <div style="text-align:right"><strong>${esc(shop.name)}</strong><div class="muted">${addr(shop.billingAddress)}</div><div class="muted">${esc(shop.email)}</div></div>
  </header>
  <section class="grid">
    <div><h3>Invoice date</h3>${esc(new Date(o.processedAt).toLocaleDateString("en", { dateStyle: "long" }))}</div>
    <div><h3>Bill to</h3>${addr(o.billingAddress)}</div>
    <div><h3>Ship to</h3>${addr(o.shippingAddress)}</div>
    <div><h3>Payment</h3>${esc(String(o.displayFinancialStatus || "").replace(/_/g, " ").toLowerCase())}</div>
  </section>
  <table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="totals">
    <div><span>Subtotal</span><span>${money(o.subtotalPriceSet?.shopMoney)}</span></div>
    ${discount > 0 ? `<div><span>Discounts</span><span>−${money(o.totalDiscountsSet.shopMoney)}</span></div>` : ""}
    <div><span>Shipping</span><span>${money(o.totalShippingPriceSet?.shopMoney)}</span></div>
    ${taxes}
    <div class="grand"><span>Total</span><span>${money(o.totalPriceSet?.shopMoney)}</span></div>
  </div>
  <p class="muted" style="margin-top:40px">Thank you for your order!</p>
</main></body></html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
};
