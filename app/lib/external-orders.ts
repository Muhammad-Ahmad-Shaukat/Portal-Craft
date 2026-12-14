/**
 * Orders that live outside Shopify (invoice module, Premium). Shared by the server and the admin screen.
 *
 * The merchant chooses where the invoice table's orders come from (one or more):
 *   "shopify"            1. Orders are in Shopify (default; nothing to send)
 *   "external_products"  2. Orders come from another system, products are in Shopify
 *   "external"           3. Orders and products are both outside Shopify
 * With several, customers see all their orders together, newest first.
 *
 * For 2 and 3 their system sends orders to POST /api/v1/orders with the header
 *   X-Order-Type: shopify-products   (line items point to Shopify products by variant_id, sku or product_id)
 *   X-Order-Type: custom-products    (line items carry their own title and price)
 */
import {
  validateFieldValues,
  type FieldValues,
  type InvoiceField,
} from "./invoice-module";

export type OrderSource = "shopify" | "external_products" | "external";
export const ORDER_SOURCES: OrderSource[] = [
  "shopify",
  "external_products",
  "external",
];

export type OrderType = "shopify-products" | "custom-products";
export const ORDER_TYPES: OrderType[] = ["shopify-products", "custom-products"];
/** The X-Order-Type each source accepts */
export const SOURCE_TYPE: Record<Exclude<OrderSource, "shopify">, OrderType> = {
  external_products: "shopify-products",
  external: "custom-products",
};

/**
 * A store can use several sources at once (e.g. Shopify orders + orders from an ERP).
 * Saved as a comma-separated list in InvoiceSettings.orderSource, e.g. "shopify,external".
 */
export function parseSources(
  v: string | string[] | null | undefined,
): OrderSource[] {
  const list = (Array.isArray(v) ? v : String(v ?? "").split(",")).map((x) =>
    String(x).trim(),
  );
  const out = ORDER_SOURCES.filter((s) => list.includes(s));
  return out.length ? out : ["shopify"];
}
export const serializeSources = (list: OrderSource[]) =>
  parseSources(list).join(",");
export const usesShopifyOrders = (v: string | OrderSource[]) =>
  parseSources(v).includes("shopify");
export const usesOrdersApi = (v: string | OrderSource[]) =>
  parseSources(v).some((s) => s !== "shopify");
/** Which X-Order-Type values the store accepts */
export const acceptedTypes = (v: string | OrderSource[]) =>
  parseSources(v)
    .filter((s): s is Exclude<OrderSource, "shopify"> => s !== "shopify")
    .map((s) => SOURCE_TYPE[s]);

export const API_LIMITS = {
  requestsPerMinute: 60,
  ordersPerDay: 5000,
  ordersPerRequest: 50,
  linesPerOrder: 100,
  storedOrders: 50000,
  requestBytes: 1_000_000,
  text: 255,
  note: 2000,
};

export const FINANCIAL_STATUSES = [
  "paid",
  "pending",
  "partially_paid",
  "refunded",
  "partially_refunded",
  "authorized",
  "voided",
  "expired",
];
export const FULFILLMENT_STATUSES = [
  "fulfilled",
  "unfulfilled",
  "partially_fulfilled",
  "in_progress",
  "on_hold",
  "scheduled",
];

export type Address = {
  name: string;
  company: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  zip: string;
  country: string;
};
export type ExternalLine = {
  /** Shopify variant to look up (type shopify-products), as given by the merchant */
  variantRef?: { variantId?: string; sku?: string; productId?: string };
  title: string;
  variantTitle: string;
  sku: string;
  quantity: number;
  /** Unit price; null = use the Shopify variant's price */
  price: number | null;
  discount: number;
};
export type CleanOrder = {
  externalId: string;
  name: string;
  poNumber: string | null;
  issuedAt: string;
  currency: string | null;
  customer: { id: string | null; email: string | null; name: string | null };
  company: string | null;
  financialStatus: string;
  fulfillmentStatus: string | null;
  lines: ExternalLine[];
  discount: number;
  shipping: number;
  taxLines: { title: string; rate: number; price: number }[];
  tax: number | null;
  total: number | null;
  balanceDue: number | null;
  billingAddress: Address | null;
  shippingAddress: Address | null;
  note: string;
  fields: FieldValues;
};

const str = (v: unknown, max = API_LIMITS.text) =>
  v === undefined || v === null ? "" : String(v).trim().slice(0, max);
const has = (v: unknown) =>
  v !== undefined && v !== null && String(v).trim() !== "";

function amount(v: unknown): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * 10000) / 10000;
}

function address(v: any): Address | null {
  if (!v || typeof v !== "object") return null;
  const a = {
    name: str(v.name),
    company: str(v.company),
    address1: str(v.address1),
    address2: str(v.address2),
    city: str(v.city),
    province: str(v.province),
    zip: str(v.zip),
    country: str(v.country),
  };
  return Object.values(a).some(Boolean) ? a : null;
}

/** Normalises a Shopify customer id ("123" or a GID) to a GID, or null */
export function customerGid(v: unknown) {
  const s = str(v);
  if (/^\d{1,20}$/.test(s)) return `gid://shopify/Customer/${s}`;
  if (/^gid:\/\/shopify\/Customer\/\d{1,20}$/.test(s)) return s;
  return null;
}

/**
 * Checks one order from the API. Returns the cleaned order, or a list of problems
 * ("line_items[0].price: required") the merchant can fix.
 */
export function validateExternalOrder(
  input: any,
  type: OrderType,
  fieldDefs: InvoiceField[],
): { order?: CleanOrder; errors: string[] } {
  const errors: string[] = [];
  if (!input || typeof input !== "object" || Array.isArray(input))
    return { errors: ["order: must be a JSON object"] };

  const externalId = str(input.id, 100);
  if (!externalId)
    errors.push(
      "id: required (your own order id, used to update the order later)",
    );

  const c =
    input.customer && typeof input.customer === "object" ? input.customer : {};
  const email = str(c.email).toLowerCase();
  const cid = has(c.id) ? customerGid(c.id) : null;
  if (has(c.id) && !cid)
    errors.push(
      "customer.id: must be a Shopify customer id, like 7012345678901",
    );
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.push("customer.email: not a valid email address");
  if (!email && !cid)
    errors.push(
      "customer.email: required (or customer.id). It must match the customer's account in your Shopify store",
    );

  let issuedAt = new Date().toISOString();
  if (has(input.date)) {
    const d = new Date(String(input.date));
    if (Number.isNaN(d.getTime()))
      errors.push("date: use a date like 2026-12-14 or 2026-12-14T10:30:00Z");
    else issuedAt = d.toISOString();
  }

  let currency: string | null = null;
  if (has(input.currency)) {
    currency = str(input.currency).toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency))
      errors.push("currency: use a 3-letter code like USD or EUR");
  }

  const fin = has(input.financial_status)
    ? str(input.financial_status).toLowerCase()
    : "pending";
  if (!FINANCIAL_STATUSES.includes(fin))
    errors.push(
      `financial_status: use one of ${FINANCIAL_STATUSES.join(", ")}`,
    );
  const ful = has(input.fulfillment_status)
    ? str(input.fulfillment_status).toLowerCase()
    : null;
  if (ful && !FULFILLMENT_STATUSES.includes(ful))
    errors.push(
      `fulfillment_status: use one of ${FULFILLMENT_STATUSES.join(", ")}`,
    );

  const rawLines = input.line_items;
  const lines: ExternalLine[] = [];
  if (!Array.isArray(rawLines) || !rawLines.length)
    errors.push("line_items: required, with at least one item");
  else if (rawLines.length > API_LIMITS.linesPerOrder)
    errors.push(`line_items: max ${API_LIMITS.linesPerOrder} items per order`);
  else
    rawLines.forEach((li: any, i: number) => {
      const at = `line_items[${i}]`;
      if (!li || typeof li !== "object")
        return void errors.push(`${at}: must be an object`);
      const quantity = Number(li.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000)
        errors.push(`${at}.quantity: required, a whole number of 1 or more`);
      const price = amount(li.price);
      if (Number.isNaN(price) || (price !== null && price < 0))
        errors.push(`${at}.price: must be a number like 19.99`);
      const discount = amount(li.discount) ?? 0;
      if (Number.isNaN(discount) || discount < 0)
        errors.push(`${at}.discount: must be a number like 2.50`);
      const variantId = has(li.variant_id) ? str(li.variant_id) : "";
      const sku = has(li.sku) ? str(li.sku, 100) : "";
      const productId = has(li.product_id) ? str(li.product_id) : "";

      if (type === "shopify-products") {
        if (!variantId && !sku && !productId)
          errors.push(
            `${at}: variant_id, sku or product_id required (the Shopify product)`,
          );
        if (
          variantId &&
          !/^(gid:\/\/shopify\/ProductVariant\/)?\d{1,20}$/.test(variantId)
        )
          errors.push(
            `${at}.variant_id: must be a Shopify variant id, like 44012345678901`,
          );
        if (
          productId &&
          !/^(gid:\/\/shopify\/Product\/)?\d{1,20}$/.test(productId)
        )
          errors.push(
            `${at}.product_id: must be a Shopify product id, like 8012345678901 (the number at the end of the product's admin link)`,
          );
      } else {
        if (!has(li.title)) errors.push(`${at}.title: required`);
        if (price === null) errors.push(`${at}.price: required`);
      }
      lines.push({
        variantRef:
          type === "shopify-products"
            ? {
                // Most precise first: variant_id, then sku, then product_id
                variantId: variantId || undefined,
                sku: variantId ? undefined : sku || undefined,
                productId:
                  variantId || sku ? undefined : productId || undefined,
              }
            : undefined,
        title: str(li.title),
        variantTitle: str(li.variant_title),
        sku,
        quantity: Number.isInteger(quantity) ? quantity : 0,
        price: price === null || Number.isNaN(price) ? null : price,
        discount: Number.isNaN(discount) ? 0 : discount,
      });
    });

  const money = (key: string) => {
    const v = amount(input[key]);
    if (Number.isNaN(v) || (v !== null && v < 0)) {
      errors.push(`${key}: must be a number like 10.00`);
      return null;
    }
    return v;
  };
  const discount = money("discount") ?? 0;
  const shipping = money("shipping") ?? 0;
  const tax = money("tax");
  const total = money("total");
  const balanceDue = money("balance_due");

  const taxLines: CleanOrder["taxLines"] = [];
  if (input.tax_lines !== undefined) {
    if (!Array.isArray(input.tax_lines) || input.tax_lines.length > 10)
      errors.push("tax_lines: a list of up to 10 { title, rate, price }");
    else
      input.tax_lines.forEach((t: any, i: number) => {
        const rate = Number(t?.rate);
        const price = amount(t?.price);
        if (!has(t?.title)) errors.push(`tax_lines[${i}].title: required`);
        if (!Number.isFinite(rate) || rate < 0 || rate > 1)
          errors.push(`tax_lines[${i}].rate: a fraction like 0.21 for 21%`);
        if (price === null || Number.isNaN(price))
          errors.push(`tax_lines[${i}].price: required, a number like 4.20`);
        taxLines.push({
          title: str(t?.title, 60),
          rate: Number.isFinite(rate) ? rate : 0,
          price: price && !Number.isNaN(price) ? price : 0,
        });
      });
  }

  let fields: FieldValues = {};
  if (input.fields !== undefined && input.fields !== null) {
    const r = validateFieldValues(fieldDefs, input.fields);
    for (const [k, msg] of Object.entries(r.errors))
      errors.push(`fields.${k}: ${msg}`);
    fields = Object.fromEntries(
      Object.entries(r.values).filter(([, v]) => v !== null),
    ) as FieldValues;
  }

  if (errors.length) return { errors };
  return {
    errors,
    order: {
      externalId,
      name: str(input.name, 60) || externalId,
      poNumber: str(input.po_number, 100) || null,
      issuedAt,
      currency,
      customer: { id: cid, email: email || null, name: str(c.name) || null },
      company: str(input.company) || null,
      financialStatus: fin,
      fulfillmentStatus: ful,
      lines,
      discount,
      shipping,
      taxLines,
      tax,
      total,
      balanceDue,
      billingAddress: address(input.billing_address),
      shippingAddress: address(input.shipping_address),
      note: str(input.note, API_LIMITS.note),
      fields,
    },
  };
}

/** Example orders shown on the admin screen, one per order type */
export function sampleOrderPayload(type: OrderType) {
  const common = {
    id: "ERP-10045",
    name: "INV-10045",
    po_number: "PO-2026-0187",
    date: "2026-12-14",
    currency: "USD",
    customer: { email: "buyer@example.com", name: "Sam Buyer" },
    company: "Example Ltd",
    financial_status: "paid",
  };
  const lines =
    type === "shopify-products"
      ? [
          { variant_id: "44012345678901", quantity: 2 },
          { sku: "LAMP-02", quantity: 1, price: 39.0 },
        ]
      : [
          { title: "Consulting (hours)", quantity: 4, price: 120.0 },
          {
            title: "Office chair",
            variant_title: "Black",
            sku: "CH-1",
            quantity: 1,
            price: 189.0,
            discount: 10,
          },
        ];
  return {
    ...common,
    line_items: lines,
    shipping: 15.0,
    tax_lines: [{ title: "Sales tax", rate: 0.08, price: 52.32 }],
    billing_address: {
      name: "Sam Buyer",
      company: "Example Ltd",
      address1: "2 Market Road",
      city: "Springfield",
      zip: "10002",
      country: "United States",
    },
    note: "Thank you for your business",
    fields: {},
  };
}
