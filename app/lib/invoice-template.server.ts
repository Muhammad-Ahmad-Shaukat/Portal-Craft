import crypto from "node:crypto";
import { Liquid } from "liquidjs";
import sanitizeHtml from "sanitize-html";
import type { FieldValues, InvoiceField } from "./invoice-module";
import { INVOICE_LIMITS } from "./invoice-module";

/**
 * Premium "Custom invoice design": the merchant writes HTML + CSS + Liquid, we render it with the
 * order's data. No JavaScript, enforced twice:
 *   1. script tags, on* attributes, javascript: links, iframes/objects/forms are stripped (sanitizeHtml)
 *   2. the page is sent with a Content-Security-Policy that only allows our own print-button script
 * Liquid runs with no file access (includes only from an empty in-memory set) and with time,
 * memory and size limits, so a broken template can't hang the server.
 */

const newEngine = () =>
  new Liquid({
    templates: {}, // {% include %} / {% render %} can't read files from our server
    ownPropertyOnly: true,
    strictFilters: false,
    strictVariables: false,
    outputEscape: "escape", // order data is escaped; use {{ x | raw }} for trusted HTML
    parseLimit: INVOICE_LIMITS.template,
    renderLimit: 1500, // ms
    memoryLimit: 20_000_000,
  });
const engine = newEngine();

/** Shopify-style money filters: amounts are in cents, like in Shopify's Liquid */
function fmtMoney(cents: unknown, currency: string, locale: string, withCode = false, symbol = true) {
  const n = Number(cents);
  if (!Number.isFinite(n)) return "";
  const amount = n / 100;
  try {
    if (!symbol) return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
    const s = new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
    return withCode ? `${s} ${currency}` : s;
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

const BLOCKED_TAGS = new Set(["script", "iframe", "frame", "frameset", "object", "embed", "applet", "base", "form", "portal", "noscript"]);

export function sanitizeInvoiceHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: false, // everything except BLOCKED_TAGS (below)
    allowedAttributes: false, // everything except on* and http-equiv (below)
    allowVulnerableTags: true, // keep <style>: CSS is allowed, scripts are blocked by CSP anyway
    allowedSchemes: ["http", "https", "mailto", "tel", "data"],
    allowProtocolRelative: false,
    exclusiveFilter: (frame) => BLOCKED_TAGS.has(frame.tag),
    transformTags: {
      "*": (tagName, attribs) => {
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(attribs)) {
          const key = k.toLowerCase();
          if (key.startsWith("on") || key === "http-equiv" || key === "srcdoc" || key === "formaction") continue;
          if (/^\s*(javascript|vbscript):/i.test(String(v))) continue;
          clean[k] = v;
        }
        return { tagName, attribs: clean };
      },
    },
  });
}

type Money = { amount: string; currencyCode: string } | null | undefined;
const cents = (m: Money) => (m ? Math.round(Number(m.amount) * 100) : 0);

function address(a: any) {
  if (!a) return null;
  return {
    name: a.name ?? "",
    company: a.company ?? "",
    address1: a.address1 ?? "",
    address2: a.address2 ?? "",
    city: a.city ?? "",
    province: a.province ?? "",
    zip: a.zip ?? "",
    country: a.country ?? "",
  };
}

/** The data a template can use. Names follow Shopify's Liquid order object where possible. */
export function invoiceContext(data: any, fieldDefs: InvoiceField[], values: FieldValues, labels: Record<string, string>, lang: string) {
  const o = data.order;
  const currency = o.totalPriceSet?.shopMoney?.currencyCode ?? "USD";
  return {
    lang,
    shop: {
      name: data.shop?.name ?? "",
      email: data.shop?.email ?? "",
      address: address(data.shop?.billingAddress),
    },
    order: {
      id: o.id,
      name: o.name,
      po_number: o.poNumber ?? "",
      processed_at: o.processedAt,
      created_at: o.processedAt,
      email: o.email ?? "",
      note: o.note ?? "",
      financial_status: String(o.displayFinancialStatus ?? "").toLowerCase(),
      currency,
      customer: { name: o.customer?.displayName ?? o.billingAddress?.name ?? "", email: o.email ?? "" },
      billing_address: address(o.billingAddress),
      shipping_address: address(o.shippingAddress),
      line_items: (o.lineItems?.nodes ?? []).map((li: any) => ({
        title: li.title,
        variant_title: li.variantTitle ?? "",
        sku: li.sku ?? "",
        quantity: li.quantity,
        price: cents(li.originalUnitPriceSet?.shopMoney),
        line_price: cents(li.discountedTotalSet?.shopMoney),
      })),
      subtotal_price: cents(o.subtotalPriceSet?.shopMoney),
      total_discounts: cents(o.totalDiscountsSet?.shopMoney),
      shipping_price: cents(o.totalShippingPriceSet?.shopMoney),
      total_tax: cents(o.totalTaxSet?.shopMoney),
      total_price: cents(o.totalPriceSet?.shopMoney),
      tax_lines: (o.taxLines ?? []).map((t: any) => ({ title: t.title, rate: Number(t.rate), price: cents(t.priceSet?.shopMoney) })),
    },
    invoice: {
      fields: values,
      field_labels: Object.fromEntries(fieldDefs.map((f) => [f.key, f.label])),
      labels,
    },
  };
}

/** Renders the merchant's template to safe HTML. Throws if the template is broken. */
export async function renderInvoiceTemplate(template: string, ctx: ReturnType<typeof invoiceContext>) {
  if (template.length > INVOICE_LIMITS.template) throw new Error(`Template is too long (max ${INVOICE_LIMITS.template} characters)`);
  const currency = ctx.order.currency;
  const locale = ctx.lang;
  const local = newEngine();
  local.registerFilter("money", (v: unknown) => fmtMoney(v, currency, locale));
  local.registerFilter("money_with_currency", (v: unknown) => fmtMoney(v, currency, locale, true));
  local.registerFilter("money_without_currency", (v: unknown) => fmtMoney(v, currency, locale, false, false));
  const html = await local.parseAndRender(template, ctx);
  return sanitizeInvoiceHtml(html);
}

/** Checks a template parses (used when the merchant saves). Returns an error message or null. */
export function checkTemplate(template: string): string | null {
  if (template.length > INVOICE_LIMITS.template) return `Template is too long (max ${INVOICE_LIMITS.template} characters)`;
  try {
    engine.parse(template);
    return null;
  } catch (e: any) {
    return String(e?.message || e).split("\n")[0].slice(0, 300);
  }
}

/**
 * Wraps the rendered invoice in a full page with a Print / Save as PDF button and strict security
 * headers. The button's tiny script is the only script allowed (by nonce).
 */
export function invoiceDocument(body: string, opts: { lang: string; title: string; printLabel: string }) {
  const nonce = crypto.randomBytes(16).toString("base64");
  const bar = `<div class="ac-print-bar"><button type="button" id="ac-print">${escapeHtml(opts.printLabel)}</button></div>
<style>.ac-print-bar{position:sticky;top:0;display:flex;justify-content:flex-end;padding:10px 16px;background:rgba(255,255,255,.92);border-bottom:1px solid #e3e3e3;z-index:99999;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.ac-print-bar button{background:#111;color:#fff;border:0;border-radius:8px;padding:9px 16px;font-size:14px;cursor:pointer}
@media print{.ac-print-bar{display:none!important}}</style>
<script nonce="${nonce}">document.getElementById("ac-print").addEventListener("click",function(){window.print()});</script>`;
  const isFullDoc = /<html[\s>]/i.test(body);
  const html = isFullDoc
    ? /<body[^>]*>/i.test(body)
      ? body.replace(/<body([^>]*)>/i, (m) => `${m}${bar}`)
      : body.replace(/<\/html>/i, `${bar}</html>`)
    : `<!doctype html><html lang="${escapeHtml(opts.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(opts.title)}</title></head><body>${bar}${body}</body></html>`;
  const csp = [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    "style-src 'unsafe-inline' https:",
    "img-src https: data:",
    "font-src https: data:",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join("; ");
  return { html, csp };
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

/** Starting point for merchants: the standard invoice, written in Liquid. */
export const STARTER_TEMPLATE = `<style>
  @page { size: A4; margin: 16mm; }
  body { font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1a1a1a; margin: 0; }
  .sheet { max-width: 820px; margin: 24px auto; padding: 0 24px; }
  header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 2px solid #111; padding-bottom: 16px; margin-bottom: 24px; }
  h1 { margin: 0; font-size: 28px; }
  .muted { color: #6b6b6b; font-size: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; margin-bottom: 24px; }
  h3 { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #6b6b6b; margin: 0 0 6px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; text-transform: uppercase; color: #6b6b6b; border-bottom: 1px solid #e3e3e3; padding: 8px 6px; }
  td { border-bottom: 1px solid #e3e3e3; padding: 10px 6px; vertical-align: top; }
  .num { text-align: right; white-space: nowrap; }
  .totals { margin-left: auto; margin-top: 16px; width: min(320px, 100%); }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .grand { border-top: 2px solid #111; margin-top: 6px; padding-top: 10px; font-weight: 700; font-size: 16px; }
</style>
<div class="sheet">
  <header>
    <div>
      <h1>Invoice</h1>
      <div class="muted">Order {{ order.name }}{% if order.po_number != blank %} · PO {{ order.po_number }}{% endif %}</div>
    </div>
    <div style="text-align:right">
      <strong>{{ shop.name }}</strong>
      <div class="muted">{{ shop.address.address1 }}<br>{{ shop.address.zip }} {{ shop.address.city }}<br>{{ shop.address.country }}</div>
      <div class="muted">{{ shop.email }}</div>
    </div>
  </header>

  <section class="grid">
    <div><h3>Date</h3>{{ order.processed_at | date: "%B %-d, %Y" }}</div>
    <div><h3>Bill to</h3>{{ order.billing_address.name }}<br>{{ order.billing_address.company }}<br>{{ order.billing_address.address1 }}<br>{{ order.billing_address.zip }} {{ order.billing_address.city }}</div>
    <div><h3>Ship to</h3>{{ order.shipping_address.name }}<br>{{ order.shipping_address.address1 }}<br>{{ order.shipping_address.zip }} {{ order.shipping_address.city }}</div>
    {% for field in invoice.fields %}
      <div><h3>{{ invoice.field_labels[field[0]] | default: field[0] }}</h3>{{ field[1] }}</div>
    {% endfor %}
  </section>

  <table>
    <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead>
    <tbody>
      {% for item in order.line_items %}
        <tr>
          <td>{{ item.title }}{% if item.variant_title != blank %}<div class="muted">{{ item.variant_title }}</div>{% endif %}</td>
          <td class="num">{{ item.quantity }}</td>
          <td class="num">{{ item.price | money }}</td>
          <td class="num">{{ item.line_price | money }}</td>
        </tr>
      {% endfor %}
    </tbody>
  </table>

  <div class="totals">
    <div><span>Subtotal</span><span>{{ order.subtotal_price | money }}</span></div>
    {% if order.total_discounts > 0 %}<div><span>Discounts</span><span>−{{ order.total_discounts | money }}</span></div>{% endif %}
    <div><span>Shipping</span><span>{{ order.shipping_price | money }}</span></div>
    {% for tax in order.tax_lines %}<div><span>{{ tax.title }}</span><span>{{ tax.price | money }}</span></div>{% endfor %}
    <div class="grand"><span>Total</span><span>{{ order.total_price | money_with_currency }}</span></div>
  </div>

  <p class="muted" style="margin-top:40px">Thank you for your order.</p>
</div>
`;
