import prisma from "../db.server";
import { ApiError } from "./api-errors.server";
import {
  cellText,
  listInvoiceRows,
  type InvoiceSettingsView,
} from "./invoice-module.server";
import {
  API_LIMITS,
  type CleanOrder,
  type ExternalLine,
} from "./external-orders";
import type { FieldValues } from "./invoice-module";
import type { Lang } from "../i18n/lang";

type Admin = {
  graphql: (
    query: string,
    opts?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

async function gql<T = any>(
  admin: Admin,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const res = await admin.graphql(query, { variables });
  const body: any = await res.json();
  if (body.errors) {
    const list = Array.isArray(body.errors) ? body.errors : [body.errors];
    // Shopify's API budget for this store is used up for a moment: ask the caller to retry shortly
    if (
      list.some(
        (e: any) =>
          e?.extensions?.code === "THROTTLED" ||
          /throttl/i.test(String(e?.message ?? "")),
      )
    ) {
      throw new ApiError(
        503,
        "shopify_busy",
        "Shopify is busy for this store right now. Please retry in a few seconds.",
        {
          headers: { "Retry-After": "2" },
        },
      );
    }
    console.error(
      "External orders GraphQL error",
      JSON.stringify(body.errors).slice(0, 1000),
    );
    throw new ApiError(
      502,
      "shopify_unavailable",
      "Shopify didn't answer as expected. Please retry in a few seconds.",
      {
        headers: { "Retry-After": "5" },
      },
    );
  }
  return body.data as T;
}

/** What we keep in ExternalOrder.data */
export type StoredData = {
  lines: {
    title: string;
    variantTitle: string;
    sku: string;
    variantId: string | null;
    quantity: number;
    price: number;
    discount: number;
    lineTotal: number;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  taxLines: { title: string; rate: number; price: number }[];
  total: number;
  balanceDue: number;
  billingAddress: CleanOrder["billingAddress"];
  shippingAddress: CleanOrder["shippingAddress"];
  note: string;
  fields: FieldValues;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------- Shopify lookups

const currencyCache = new Map<string, { at: number; code: string }>();
async function shopCurrency(admin: Admin, shop: string) {
  const hit = currencyCache.get(shop);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.code;
  const data = await gql(
    admin,
    `#graphql
    query ShopCurrency { shop { currencyCode } }`,
  );
  const code = data?.shop?.currencyCode ?? "USD";
  currencyCache.set(shop, { at: Date.now(), code });
  return code;
}

type Variant = {
  id: string;
  title: string;
  sku: string | null;
  price: string;
  product: { title: string };
};

/**
 * For "shopify-products" orders: finds each line's Shopify variant (by variant_id or sku) and fills in
 * the product name, variant name, SKU and, when no price was sent, the Shopify price.
 * Returns problems per line when a variant can't be found.
 */
const productGid = (id: string) =>
  id.startsWith("gid://") ? id : `gid://shopify/Product/${id}`;

async function fillFromShopify(admin: Admin, orders: CleanOrder[]) {
  const ids = new Set<string>();
  const skus = new Set<string>();
  const products = new Set<string>();
  for (const o of orders)
    for (const l of o.lines) {
      if (l.variantRef?.variantId)
        ids.add(
          l.variantRef.variantId.startsWith("gid://")
            ? l.variantRef.variantId
            : `gid://shopify/ProductVariant/${l.variantRef.variantId}`,
        );
      else if (l.variantRef?.sku) skus.add(l.variantRef.sku);
      else if (l.variantRef?.productId)
        products.add(productGid(l.variantRef.productId));
    }
  const byId = new Map<string, Variant>();
  const bySku = new Map<string, Variant>();
  const idList = [...ids];
  for (let i = 0; i < idList.length; i += 100) {
    const data = await gql(
      admin,
      `#graphql
      query OrderVariantsById($ids: [ID!]!) {
        nodes(ids: $ids) { ... on ProductVariant { id title sku price product { title } } }
      }`,
      { ids: idList.slice(i, i + 100) },
    );
    for (const v of data?.nodes ?? []) if (v?.id) byId.set(v.id, v);
  }
  const skuList = [...skus];
  for (let i = 0; i < skuList.length; i += 50) {
    const q = skuList
      .slice(i, i + 50)
      .map((s) => `sku:"${s.replace(/["\\]/g, "")}"`)
      .join(" OR ");
    const data = await gql(
      admin,
      `#graphql
      query OrderVariantsBySku($query: String!) {
        productVariants(first: 250, query: $query) { nodes { id title sku price product { title } } }
      }`,
      { query: q },
    );
    for (const v of data?.productVariants?.nodes ?? [])
      if (v?.sku && !bySku.has(v.sku)) bySku.set(v.sku, v);
  }

  const byProduct = new Map<
    string,
    { title: string; variants: Omit<Variant, "product">[] }
  >();
  const productList = [...products];
  for (let i = 0; i < productList.length; i += 100) {
    const data = await gql(
      admin,
      `#graphql
      query OrderProductsById($ids: [ID!]!) {
        nodes(ids: $ids) { ... on Product { id title variants(first: 100) { nodes { id title sku price } } } }
      }`,
      { ids: productList.slice(i, i + 100) },
    );
    for (const p of data?.nodes ?? [])
      if (p?.id)
        byProduct.set(p.id, {
          title: p.title,
          variants: p.variants?.nodes ?? [],
        });
  }

  const problems = new Map<number, string[]>();
  const addProblem = (oi: number, msg: string) => {
    const list = problems.get(oi) ?? [];
    list.push(msg);
    problems.set(oi, list);
  };
  orders.forEach((o, oi) =>
    o.lines.forEach((l, li) => {
      if (!l.variantRef) return;
      const ref = l.variantRef;
      if (ref.productId) {
        const p = byProduct.get(productGid(ref.productId));
        if (!p) {
          addProblem(
            oi,
            `line_items[${li}].product_id: no product ${ref.productId} in your Shopify store`,
          );
          return;
        }
        // One variant: use it. Several: variant_title picks one (e.g. "Large / Blue")
        const wanted = l.variantTitle.trim().toLowerCase();
        const pick =
          p.variants.length === 1
            ? p.variants[0]
            : wanted
              ? p.variants.find((x) => x.title.trim().toLowerCase() === wanted)
              : undefined;
        if (!pick) {
          const names = p.variants
            .slice(0, 10)
            .map((x) => `"${x.title}" (variant_id ${x.id.split("/").pop()})`);
          addProblem(
            oi,
            wanted
              ? `line_items[${li}].variant_title: "${l.variantTitle}" isn't a variant of "${p.title}". Choose one of: ${names.join(", ")}`
              : `line_items[${li}]: "${p.title}" has ${p.variants.length} variants. Add variant_title, or send variant_id instead. Choose one of: ${names.join(", ")}`,
          );
          return;
        }
        l.title = l.title || p.title;
        l.variantTitle = pick.title === "Default Title" ? "" : pick.title;
        l.sku = l.sku || pick.sku || "";
        if (l.price === null) l.price = Number(pick.price);
        (l as ExternalLine & { variantId?: string }).variantId = pick.id;
        return;
      }
      const v = ref.variantId
        ? byId.get(
            ref.variantId.startsWith("gid://")
              ? ref.variantId
              : `gid://shopify/ProductVariant/${ref.variantId}`,
          )
        : bySku.get(ref.sku ?? "");
      if (!v) {
        const list = problems.get(oi) ?? [];
        list.push(
          ref.variantId
            ? `line_items[${li}].variant_id: no product variant ${ref.variantId} in your Shopify store. If this number is from a product's admin link, send it as product_id instead`
            : `line_items[${li}].sku: no product with SKU "${ref.sku}" in your Shopify store`,
        );
        problems.set(oi, list);
        return;
      }
      l.title = l.title || v.product.title;
      l.variantTitle =
        l.variantTitle || (v.title === "Default Title" ? "" : v.title);
      l.sku = l.sku || v.sku || "";
      if (l.price === null) l.price = Number(v.price);
      (l as ExternalLine & { variantId?: string }).variantId = v.id;
    }),
  );
  return problems;
}

/** Works out the money totals the merchant didn't send */
function toStored(o: CleanOrder): StoredData {
  const lines = o.lines.map((l) => {
    const price = l.price ?? 0;
    return {
      title: l.title,
      variantTitle: l.variantTitle,
      sku: l.sku,
      variantId: (l as ExternalLine & { variantId?: string }).variantId ?? null,
      quantity: l.quantity,
      price,
      discount: l.discount,
      lineTotal: round2(Math.max(0, price * l.quantity - l.discount)),
    };
  });
  const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
  const tax = o.tax ?? round2(o.taxLines.reduce((s, t) => s + t.price, 0));
  const total = o.total ?? round2(subtotal - o.discount + o.shipping + tax);
  const paid =
    o.financialStatus === "paid" ||
    o.financialStatus === "refunded" ||
    o.financialStatus === "voided";
  return {
    lines,
    subtotal,
    discount: o.discount,
    shipping: o.shipping,
    tax,
    taxLines: o.taxLines,
    total,
    balanceDue: o.balanceDue ?? (paid ? 0 : total),
    billingAddress: o.billingAddress,
    shippingAddress: o.shippingAddress,
    note: o.note,
    fields: o.fields,
  };
}

// ---------------------------------------------------------------- saving

/**
 * Saves orders (creates new ones, updates ones whose id was sent before).
 * Returns per-order results in the same order as sent.
 */
export async function saveExternalOrders(
  admin: Admin,
  shop: string,
  orders: CleanOrder[],
) {
  const results: {
    id: string;
    status: "created" | "updated" | "error";
    errors?: string[];
  }[] = orders.map((o) => ({ id: o.externalId, status: "created" }));
  const problems = await fillFromShopify(admin, orders);
  const currency = orders.some((o) => !o.currency)
    ? await shopCurrency(admin, shop)
    : "USD";

  const existing = new Set(
    (
      await prisma.externalOrder.findMany({
        where: { shop, externalId: { in: orders.map((o) => o.externalId) } },
        select: { externalId: true },
      })
    ).map((r) => r.externalId),
  );
  const newCount = orders.filter(
    (o, i) => !problems.has(i) && !existing.has(o.externalId),
  ).length;
  if (newCount) {
    const stored = await prisma.externalOrder.count({ where: { shop } });
    if (stored + newCount > API_LIMITS.storedOrders) {
      throw new ApiError(
        409,
        "storage_full",
        `Storage limit reached: max ${API_LIMITS.storedOrders} orders per store. Delete old orders (DELETE /api/v1/orders?id=...) to make room.`,
      );
    }
  }

  const writes: { where: any; create: any; update: any }[] = [];
  for (const [i, o] of orders.entries()) {
    if (problems.has(i)) {
      results[i] = {
        id: o.externalId,
        status: "error",
        errors: problems.get(i),
      };
      continue;
    }
    const data = toStored(o);
    const row = {
      name: o.name,
      poNumber: o.poNumber,
      customerId: o.customer.id,
      customerEmail: o.customer.email,
      customerName: o.customer.name ?? o.billingAddress?.name ?? null,
      company: o.company ?? o.billingAddress?.company ?? null,
      currency: o.currency ?? currency,
      issuedAt: new Date(o.issuedAt),
      financialStatus: o.financialStatus.toUpperCase(),
      fulfillmentStatus: o.fulfillmentStatus
        ? o.fulfillmentStatus.toUpperCase()
        : null,
      data: data as any,
    };
    writes.push({
      where: { shop_externalId: { shop, externalId: o.externalId } },
      create: { shop, externalId: o.externalId, ...row },
      update: row,
    });
    results[i] = {
      id: o.externalId,
      status: existing.has(o.externalId) ? "updated" : "created",
    };
  }
  // All valid orders are saved together: if anything fails, none are saved (safe to retry).
  // Two requests creating the same id at the same moment can clash once; then the retry updates it.
  if (writes.length) {
    const save = () =>
      prisma.$transaction(writes.map((w) => prisma.externalOrder.upsert(w)));
    try {
      await save();
    } catch (e: any) {
      if (e?.code !== "P2002") throw e;
      await save();
    }
  }
  return results;
}

/** One order as the API returns it */
export function apiView(
  r: Awaited<ReturnType<typeof prisma.externalOrder.findFirst>>,
) {
  if (!r) return null;
  const d = r.data as unknown as StoredData;
  return {
    id: r.externalId,
    name: r.name,
    po_number: r.poNumber,
    date: r.issuedAt.toISOString(),
    currency: r.currency,
    customer: {
      id: r.customerId,
      email: r.customerEmail,
      name: r.customerName,
    },
    company: r.company,
    financial_status: r.financialStatus.toLowerCase(),
    fulfillment_status: r.fulfillmentStatus?.toLowerCase() ?? null,
    line_items: d.lines.map((l) => ({
      title: l.title,
      variant_title: l.variantTitle,
      sku: l.sku,
      variant_id: l.variantId,
      quantity: l.quantity,
      price: l.price,
      discount: l.discount,
      total: l.lineTotal,
    })),
    subtotal: d.subtotal,
    discount: d.discount,
    shipping: d.shipping,
    tax: d.tax,
    tax_lines: d.taxLines,
    total: d.total,
    balance_due: d.balanceDue,
    billing_address: d.billingAddress,
    shipping_address: d.shippingAddress,
    note: d.note,
    fields: d.fields,
    updated_at: r.updatedAt.toISOString(),
  };
}

// ---------------------------------------------------------------- customer side

const emailCache = new Map<string, { at: number; email: string | null }>();
/** The logged-in customer's email in Shopify (to match orders sent with an email) */
export async function customerEmail(admin: Admin, customerId: string) {
  const hit = emailCache.get(customerId);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.email;
  const data = await gql(
    admin,
    `#graphql
    query InvoiceCustomerEmail($id: ID!) { customer(id: $id) { defaultEmailAddress { emailAddress } } }`,
    { id: customerId },
  );
  const email =
    (
      data?.customer?.defaultEmailAddress?.emailAddress as string | undefined
    )?.toLowerCase() ?? null;
  emailCache.set(customerId, { at: Date.now(), email });
  return email;
}

function whoseOrders(shop: string, customerId: string, email: string | null) {
  return {
    shop,
    OR: [{ customerId }, ...(email ? [{ customerEmail: email }] : [])],
  };
}

/** Shapes a stored order like a Shopify order node, so the same column code works for both */
function asOrderNode(
  r: {
    id: string;
    name: string;
    poNumber: string | null;
    issuedAt: Date;
    financialStatus: string;
    fulfillmentStatus: string | null;
    customerName: string | null;
    company: string | null;
    currency: string;
    data: unknown;
  },
  customerId: string,
) {
  const d = r.data as StoredData;
  const m = (amount: number) => ({
    shopMoney: { amount: String(amount), currencyCode: r.currency },
  });
  return {
    id: r.id,
    name: r.name,
    processedAt: r.issuedAt.toISOString(),
    cancelledAt: null,
    poNumber: r.poNumber,
    displayFinancialStatus: r.financialStatus,
    displayFulfillmentStatus: r.fulfillmentStatus ?? "",
    customer: { id: customerId, displayName: r.customerName ?? "" },
    billingAddress: {
      name: d.billingAddress?.name || r.customerName || "",
      company: r.company ?? "",
    },
    totalPriceSet: m(d.total),
    totalOutstandingSet: m(d.balanceDue),
    invoiceFields: { jsonValue: d.fields },
  };
}

type Key = { at: string; id: string };
const encode = (v: unknown) =>
  Buffer.from(JSON.stringify(v)).toString("base64url");
function decode<T>(v: string | undefined): T | null {
  if (!v) return null;
  try {
    return JSON.parse(Buffer.from(v, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

/** One page of this customer's API orders, newest first, starting after `after` */
async function externalPage(
  admin: Admin,
  shop: string,
  customerId: string,
  settings: InvoiceSettingsView,
  opts: { take: number; after: Key | null; q?: string; lang: Lang },
) {
  const email = await customerEmail(admin, customerId);
  const q = (opts.q ?? "").trim().replace(/^#/, "").slice(0, 60);
  const and: any[] = [];
  if (q) {
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { poNumber: { contains: q, mode: "insensitive" as const } },
        { externalId: { contains: q, mode: "insensitive" as const } },
      ],
    });
  }
  if (opts.after) {
    const at = new Date(opts.after.at);
    and.push({
      OR: [
        { issuedAt: { lt: at } },
        { issuedAt: at, id: { lt: opts.after.id } },
      ],
    });
  }
  const found = await prisma.externalOrder.findMany({
    where: {
      ...whoseOrders(shop, customerId, email),
      ...(and.length ? { AND: and } : {}),
    },
    orderBy: [{ issuedAt: "desc" }, { id: "desc" }],
    take: opts.take + 1,
  });
  return {
    rows: found.slice(0, opts.take).map((r) => ({
      id: `ext_${r.id}`,
      cells: settings.columns.map((col) =>
        col.source.startsWith("mf:")
          ? ""
          : cellText(
              col,
              asOrderNode(r, customerId),
              settings.fields,
              opts.lang,
            ),
      ),
      at: r.issuedAt.toISOString(),
      key: { at: r.issuedAt.toISOString(), id: r.id } as Key,
    })),
    hasNext: found.length > opts.take,
  };
}

/** The customer's invoice table, from orders sent through the API */
export async function listExternalRows(
  admin: Admin,
  shop: string,
  customerId: string,
  settings: InvoiceSettingsView,
  opts: { size: number; after?: string; q?: string; lang: Lang },
) {
  const size = Math.min(25, Math.max(5, opts.size));
  const page = await externalPage(admin, shop, customerId, settings, {
    take: size,
    after: decode<Key>(opts.after),
    q: opts.q,
    lang: opts.lang,
  });
  const last = page.rows[page.rows.length - 1];
  return {
    columns: settings.columns.map((c) => ({ id: c.id, label: c.label })),
    rows: page.rows.map(({ id, cells }) => ({ id, cells })),
    nextCursor: page.hasNext && last ? encode(last.key) : null,
  };
}

/**
 * Shopify orders and API orders together, newest first. The cursor remembers where each
 * source got to, so paging never skips or repeats an order.
 */
export async function listMergedRows(
  admin: Admin,
  shop: string,
  customerId: string,
  settings: InvoiceSettingsView,
  opts: { size: number; after?: string; q?: string; lang: Lang },
) {
  const size = Math.min(25, Math.max(5, opts.size));
  type C = { s: string | null; sd: boolean; e: Key | null; ed: boolean };
  const c: C = decode<C>(opts.after) ?? {
    s: null,
    sd: false,
    e: null,
    ed: false,
  };

  const [shopifyPart, extPart] = await Promise.all([
    c.sd
      ? null
      : listInvoiceRows(admin, customerId, settings, {
          size,
          after: c.s ?? undefined,
          q: opts.q,
          lang: opts.lang,
        }),
    c.ed
      ? null
      : externalPage(admin, shop, customerId, settings, {
          take: size,
          after: c.e,
          q: opts.q,
          lang: opts.lang,
        }),
  ]);
  const sRows = (
    (shopifyPart?.rows ?? []) as {
      id: string;
      cells: string[];
      at: string;
      cursor: string;
    }[]
  ).map((r) => ({ ...r, from: "s" as const }));
  const eRows = (extPart?.rows ?? []).map((r) => ({
    ...r,
    from: "e" as const,
  }));
  const merged = [...sRows, ...eRows]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, size);

  const usedS = merged.filter((r) => r.from === "s");
  const usedE = merged.filter((r) => r.from === "e");
  const next: C = {
    s: usedS.length ? (usedS[usedS.length - 1] as any).cursor : c.s,
    sd: c.sd || (!shopifyPart?.hasNext && usedS.length === sRows.length),
    e: usedE.length ? (usedE[usedE.length - 1] as any).key : c.e,
    ed: c.ed || (!extPart?.hasNext && usedE.length === eRows.length),
  };
  return {
    columns: settings.columns.map((col) => ({ id: col.id, label: col.label })),
    rows: merged.map(({ id, cells }) => ({ id, cells })),
    nextCursor: next.sd && next.ed ? null : encode(next),
  };
}

/**
 * Invoice data for an API order, in the same shape getInvoiceOrder returns for Shopify orders,
 * or null if it isn't this customer's order.
 */
export async function getExternalInvoice(
  admin: Admin,
  shop: string,
  rowId: string,
  customerId: string,
) {
  const id = rowId.replace(/^ext_/, "");
  const r = await prisma.externalOrder.findFirst({ where: { id, shop } });
  if (!r) return null;
  if (r.customerId !== customerId) {
    const email = await customerEmail(admin, customerId);
    if (!email || r.customerEmail !== email) return null;
  }
  const d = r.data as unknown as StoredData;
  const m = (amount: number) => ({
    shopMoney: { amount: String(amount), currencyCode: r.currency },
  });
  const shopData = await gql(
    admin,
    `#graphql
    query InvoiceShop { shop { name email billingAddress { address1 address2 city province zip country } } }`,
  );
  return {
    shop: shopData?.shop,
    order: {
      id: `ext_${r.id}`,
      name: r.name,
      processedAt: r.issuedAt.toISOString(),
      customer: { id: customerId, displayName: r.customerName ?? "" },
      email: r.customerEmail ?? "",
      poNumber: r.poNumber,
      note: d.note,
      displayFinancialStatus: r.financialStatus,
      invoiceFields: { jsonValue: d.fields },
      billingAddress: d.billingAddress,
      shippingAddress: d.shippingAddress,
      lineItems: {
        nodes: d.lines.map((l) => ({
          title: l.title,
          variantTitle: l.variantTitle,
          sku: l.sku,
          quantity: l.quantity,
          originalUnitPriceSet: m(l.price),
          discountedTotalSet: m(l.lineTotal),
        })),
      },
      subtotalPriceSet: m(d.subtotal),
      totalDiscountsSet: m(d.discount),
      totalShippingPriceSet: m(d.shipping),
      totalTaxSet: m(d.tax),
      totalPriceSet: m(d.total),
      taxLines: d.taxLines.map((t) => ({
        title: t.title,
        rate: t.rate,
        priceSet: m(t.price),
      })),
    },
  };
}
