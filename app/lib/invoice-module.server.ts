import crypto from "node:crypto";
import prisma from "../db.server";
import { HttpError } from "./storefront.server";
import {
  DEFAULT_COLUMNS,
  FIELDS_METAFIELD,
  INVOICE_LIMITS,
  parseMetafieldSource,
  type FieldValues,
  type InvoiceColumn,
  type InvoiceField,
} from "./invoice-module";
import { PAYMENT_STATUS } from "../i18n/customer";
import type { Lang } from "../i18n/lang";

type Admin = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

async function gql<T = any>(admin: Admin, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await admin.graphql(query, { variables });
  const body: any = await res.json();
  if (body.errors) {
    console.error("Invoice module GraphQL error", JSON.stringify(body.errors));
    throw new HttpError(502, "We couldn't load your invoices right now. Please try again shortly.");
  }
  return body.data as T;
}

// ---------------------------------------------------------------- settings

export type InvoiceSettingsView = {
  columns: InvoiceColumn[];
  fields: InvoiceField[];
  hasKey: boolean;
  apiKeyHint: string | null;
  template: string | null;
  templateEnabled: boolean;
  orderSource: string;
};

export async function getInvoiceSettings(shop: string): Promise<InvoiceSettingsView> {
  const row = await prisma.invoiceSettings.findUnique({ where: { shop } });
  const columns = (row?.columns as unknown as InvoiceColumn[]) ?? [];
  return {
    columns: columns.length ? columns : DEFAULT_COLUMNS,
    fields: (row?.fields as unknown as InvoiceField[]) ?? [],
    hasKey: Boolean(row?.apiKeyHash),
    apiKeyHint: row?.apiKeyHint ?? null,
    template: row?.template ?? null,
    templateEnabled: Boolean(row?.templateEnabled),
    orderSource: row?.orderSource ?? "shopify",
  };
}

export async function saveInvoiceSettings(
  shop: string,
  data: Partial<{ columns: InvoiceColumn[]; fields: InvoiceField[]; template: string | null; templateEnabled: boolean; orderSource: string }>,
) {
  await prisma.invoiceSettings.upsert({
    where: { shop },
    create: {
      shop,
      columns: (data.columns ?? []) as any,
      fields: (data.fields ?? []) as any,
      template: data.template,
      templateEnabled: data.templateEnabled ?? false,
      orderSource: data.orderSource ?? "shopify",
    },
    update: {
      ...(data.columns ? { columns: data.columns as any } : {}),
      ...(data.fields ? { fields: data.fields as any } : {}),
      ...(data.template !== undefined ? { template: data.template } : {}),
      ...(data.templateEnabled !== undefined ? { templateEnabled: data.templateEnabled } : {}),
      ...(data.orderSource ? { orderSource: data.orderSource } : {}),
    },
  });
}

// ---------------------------------------------------------------- API key

const hashKey = (key: string) => crypto.createHash("sha256").update(key, "utf8").digest("hex");

/** Creates a new API key (the old one stops working). Returns the key; only its hash is stored. */
export async function rotateApiKey(shop: string) {
  const key = "pcik_" + crypto.randomBytes(24).toString("hex");
  await prisma.invoiceSettings.upsert({
    where: { shop },
    create: { shop, apiKeyHash: hashKey(key), apiKeyHint: key.slice(-4) },
    update: { apiKeyHash: hashKey(key), apiKeyHint: key.slice(-4) },
  });
  return key;
}

/** Finds the store an API key belongs to. */
export async function shopForApiKey(key: string) {
  if (!/^acik_[a-f0-9]{48}$/.test(key)) return null;
  const row = await prisma.invoiceSettings.findUnique({ where: { apiKeyHash: hashKey(key) }, select: { shop: true, fields: true } });
  return row ? { shop: row.shop, fields: (row.fields as unknown as InvoiceField[]) ?? [] } : null;
}

// ---------------------------------------------------------------- formatting

function money(m: { amount: string; currencyCode: string } | null | undefined, lang: string) {
  if (!m) return "";
  try {
    return new Intl.NumberFormat(lang, { style: "currency", currency: m.currencyCode }).format(Number(m.amount));
  } catch {
    return `${m.amount} ${m.currencyCode}`;
  }
}

function niceDate(iso: string | null | undefined, lang: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString(lang, { dateStyle: "medium" });
}

const humanize = (s: string) => {
  const t = String(s || "").replace(/_/g, " ").toLowerCase();
  return t ? t[0].toUpperCase() + t.slice(1) : "";
};

function fieldValue(def: InvoiceField | undefined, v: unknown, currency: string, lang: string) {
  if (v === null || v === undefined || v === "") return "";
  if (!def) return String(v);
  if (def.type === "money") return money({ amount: String(v), currencyCode: currency }, lang);
  if (def.type === "number") return Number(v).toLocaleString(lang);
  if (def.type === "date") return niceDate(String(v), lang);
  return String(v);
}

/** The text one column shows for one order. */
export function cellText(col: InvoiceColumn, o: any, fields: InvoiceField[], lang: Lang, mfAlias?: string) {
  const values: FieldValues = (o.invoiceFields?.jsonValue as FieldValues) ?? {};
  const currency = o.totalPriceSet?.shopMoney?.currencyCode ?? "USD";
  switch (col.source) {
    case "order":
      return o.name ?? "";
    case "date":
      return niceDate(o.processedAt, lang);
    case "po":
      return o.poNumber ?? "";
    case "customer":
      return o.billingAddress?.name || o.customer?.displayName || "";
    case "company":
      return o.billingAddress?.company ?? "";
    case "payment":
      return o.cancelledAt ? humanize("cancelled") : (PAYMENT_STATUS[lang]?.[o.displayFinancialStatus] ?? humanize(o.displayFinancialStatus));
    case "fulfillment":
      return humanize(o.displayFulfillmentStatus);
    case "total":
      return money(o.totalPriceSet?.shopMoney, lang);
    case "balance":
      return money(o.totalOutstandingSet?.shopMoney, lang);
  }
  if (col.source.startsWith("field:")) {
    const key = col.source.slice(6);
    return fieldValue(fields.find((f) => f.key === key), values[key], currency, lang);
  }
  if (mfAlias) {
    const mf = o[mfAlias];
    if (!mf?.value) return "";
    if (mf.type === "date" || mf.type === "date_time") return niceDate(mf.value, lang);
    if (mf.type === "boolean") return mf.value === "true" ? "✓" : "—";
    if (mf.type === "money") {
      try {
        return money(JSON.parse(mf.value), lang);
      } catch {
        return mf.value;
      }
    }
    return String(mf.value).slice(0, 300);
  }
  return "";
}

// ---------------------------------------------------------------- customer invoice table

/** Makes a search term safe to put inside Shopify's order search syntax. */
function searchTerm(q: string) {
  return q.replace(/["'\\()]/g, " ").replace(/\b(AND|OR|NOT)\b/g, " ").trim().slice(0, 60);
}

export async function listInvoiceRows(
  admin: Admin,
  customerId: string,
  settings: InvoiceSettingsView,
  opts: { size: number; after?: string; q?: string; lang: Lang },
) {
  const numericId = customerId.split("/").pop();
  if (!numericId || !/^\d+$/.test(numericId)) throw new HttpError(400, "Invalid customer.");
  const term = searchTerm(opts.q ?? "");
  let query = `customer_id:${numericId}`;
  if (term) {
    const t = term.replace(/^#/, "");
    query += ` AND (name:"#${t}" OR name:"${t}" OR po_number:"${term}")`;
  }

  // Each metafield column gets its own alias in the query (mf0, mf1, …)
  const mfColumns = settings.columns
    .map((c) => ({ c, mf: parseMetafieldSource(c.source) }))
    .filter((x) => x.mf)
    .map((x, i) => ({ ...x, alias: `mf${i}` }));
  const mfSelections = mfColumns
    .map(({ alias, mf }) => `${alias}: metafield(namespace: ${JSON.stringify(mf!.namespace)}, key: ${JSON.stringify(mf!.key)}) { value type }`)
    .join("\n");

  const data = await gql(
    admin,
    `#graphql
    query InvoiceRows($first: Int!, $after: String, $query: String!) {
      orders(first: $first, after: $after, query: $query, sortKey: PROCESSED_AT, reverse: true) {
        edges { cursor node {
          id
          name
          processedAt
          cancelledAt
          poNumber
          displayFinancialStatus
          displayFulfillmentStatus
          customer { id displayName }
          billingAddress { name company }
          totalPriceSet { shopMoney { amount currencyCode } }
          totalOutstandingSet { shopMoney { amount currencyCode } }
          invoiceFields: metafield(namespace: "${FIELDS_METAFIELD.namespace}", key: "${FIELDS_METAFIELD.key}") { jsonValue }
          ${mfSelections}
        } }
        pageInfo { hasNextPage endCursor }
      }
    }`,
    { first: Math.min(25, Math.max(5, opts.size)), after: opts.after || null, query },
  );
  const conn = data?.orders;
  const aliasFor = new Map(mfColumns.map((x) => [x.c.id, x.alias]));
  const rows = (conn?.edges ?? [])
    // Belt and braces: never show another customer's order
    .filter((e: any) => e.node?.customer?.id === customerId)
    .map((e: any) => ({
      id: e.node.id as string,
      cells: settings.columns.map((col) => cellText(col, e.node, settings.fields, opts.lang, aliasFor.get(col.id))),
      /** For merging with orders sent through the Orders API (not sent to the browser) */
      at: e.node.processedAt as string,
      cursor: e.cursor as string,
    }));
  return {
    columns: settings.columns.map((c) => ({ id: c.id, label: c.label })),
    rows,
    nextCursor: conn?.pageInfo?.hasNextPage ? (conn.pageInfo.endCursor as string) : null,
    hasNext: Boolean(conn?.pageInfo?.hasNextPage),
  };
}

// ---------------------------------------------------------------- field values (order metafield)

/** Finds an order by GID, numeric id or order name ("#1001" / "1001"). */
export async function resolveOrder(admin: Admin, ref: string) {
  const r = String(ref || "").trim();
  if (!r || r.length > 80) return null;
  if (/^gid:\/\/shopify\/Order\/\d+$/.test(r) || /^\d{6,}$/.test(r)) {
    const id = r.startsWith("gid://") ? r : `gid://shopify/Order/${r}`;
    const data = await gql(
      admin,
      `#graphql
      query FieldsOrder($id: ID!) {
        order(id: $id) { id name invoiceFields: metafield(namespace: "${FIELDS_METAFIELD.namespace}", key: "${FIELDS_METAFIELD.key}") { jsonValue } }
      }`,
      { id },
    );
    if (data?.order) return data.order;
  }
  const name = r.startsWith("#") ? r : `#${r}`;
  if (!/^#[\w-]{1,40}$/.test(name)) return null;
  const data = await gql(
    admin,
    `#graphql
    query FieldsOrderByName($query: String!) {
      orders(first: 1, query: $query) {
        nodes { id name invoiceFields: metafield(namespace: "${FIELDS_METAFIELD.namespace}", key: "${FIELDS_METAFIELD.key}") { jsonValue } }
      }
    }`,
    { query: `name:"${name}"` },
  );
  return data?.orders?.nodes?.[0] ?? null;
}

/** Merges new values into the order's metafield (null removes a value) and saves it. */
export async function writeOrderFields(admin: Admin, order: { id: string; invoiceFields?: { jsonValue?: unknown } | null }, values: FieldValues) {
  const current = (order.invoiceFields?.jsonValue as FieldValues) ?? {};
  const merged: FieldValues = { ...current };
  for (const [k, v] of Object.entries(values)) {
    if (v === null) delete merged[k];
    else merged[k] = v;
  }
  const json = JSON.stringify(merged);
  if (Buffer.byteLength(json, "utf8") > INVOICE_LIMITS.payloadBytes) {
    throw new HttpError(413, `Too much data for one order (max ${INVOICE_LIMITS.payloadBytes} bytes).`);
  }
  const data = await gql(
    admin,
    `#graphql
    mutation SetInvoiceFields($metafields: [MetafieldsSetInput!]!) {
      metafieldsSet(metafields: $metafields) {
        metafields { id }
        userErrors { field message code }
      }
    }`,
    {
      metafields: [{ ownerId: order.id, namespace: FIELDS_METAFIELD.namespace, key: FIELDS_METAFIELD.key, type: "json", value: json }],
    },
  );
  const errs = data?.metafieldsSet?.userErrors ?? [];
  if (errs.length) {
    console.error("metafieldsSet errors", JSON.stringify(errs));
    throw new HttpError(502, "Shopify didn't accept the values. Please try again.");
  }
  return merged;
}
