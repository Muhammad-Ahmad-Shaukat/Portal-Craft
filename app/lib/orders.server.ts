import { HttpError } from "./storefront.server";

type Admin = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown>; apiVersion?: any }) => Promise<Response>;
};

async function gql<T = any>(admin: Admin, query: string, variables?: Record<string, unknown>, apiVersion?: string): Promise<T> {
  const res = await admin.graphql(query, apiVersion ? { variables, apiVersion } : { variables });
  const body: any = await res.json();
  if (body.errors) {
    console.error(JSON.stringify(body.errors));
    throw new HttpError(502, "We couldn't load your orders right now. Please try again shortly.");
  }
  return body.data as T;
}

const ORDER_FIELDS = `#graphql
  fragment AcctOrder on Order {
    id
    name
    createdAt
    processedAt
    cancelledAt
    displayFinancialStatus
    displayFulfillmentStatus
    statusPageUrl
    customer { id }
    totalPriceSet { shopMoney { amount currencyCode } }
    lineItems(first: 5) {
      nodes { title quantity image { url } }
    }
    fulfillments(first: 5) {
      status
      displayStatus
      createdAt
      trackingInfo(first: 3) { company number url }
    }
    shippingAddress {
      firstName lastName address1 address2 city province provinceCode zip country countryCodeV2 phone
    }
  }
`;

export interface OrderSettings {
  orderEditWindowMinutes: number;
  allowCancel: boolean;
  allowAddressEdit: boolean;
}

export function shapeOrder(o: any, settings?: OrderSettings) {
  const createdAt = new Date(o.processedAt || o.createdAt);
  const windowMs = (settings?.orderEditWindowMinutes ?? 0) * 60_000;
  const editableUntil = new Date(createdAt.getTime() + windowMs);
  const unfulfilled = o.displayFulfillmentStatus === "UNFULFILLED";
  const open = !o.cancelledAt && unfulfilled && Date.now() < editableUntil.getTime();
  return {
    id: o.id,
    name: o.name,
    createdAt: createdAt.toISOString(),
    cancelled: Boolean(o.cancelledAt),
    financialStatus: o.displayFinancialStatus,
    fulfillmentStatus: o.displayFulfillmentStatus,
    statusPageUrl: o.statusPageUrl,
    total: o.totalPriceSet?.shopMoney,
    items: (o.lineItems?.nodes ?? []).map((li: any) => ({
      title: li.title,
      quantity: li.quantity,
      image: li.image?.url ?? null,
    })),
    shipments: (o.fulfillments ?? []).map((f: any) => ({
      status: f.displayStatus || f.status,
      date: f.createdAt,
      tracking: (f.trackingInfo ?? []).map((t: any) => ({
        company: t.company,
        number: t.number,
        url: t.url,
      })),
    })),
    shippingAddress: o.shippingAddress,
    editableUntil: settings ? editableUntil.toISOString() : null,
    canCancel: Boolean(settings?.allowCancel && open),
    canEditAddress: Boolean(settings?.allowAddressEdit && open && o.shippingAddress),
  };
}

export type ShapedOrder = ReturnType<typeof shapeOrder>;

export async function listCustomerOrders(admin: Admin, customerId: string, first: number, settings?: OrderSettings) {
  const data = await gql(
    admin,
    `#graphql
    ${ORDER_FIELDS}
    query CustomerOrders($id: ID!, $first: Int!) {
      customer(id: $id) {
        orders(first: $first, sortKey: PROCESSED_AT, reverse: true) {
          nodes { ...AcctOrder }
        }
      }
    }`,
    { id: customerId, first: Math.min(Math.max(first, 1), 25) },
  );
  return (data?.customer?.orders?.nodes ?? []).map((o: any) => shapeOrder(o, settings));
}

/** Loads an order and checks it belongs to this customer. */
export async function getCustomerOrder(admin: Admin, orderId: string, customerId: string) {
  const data = await gql(
    admin,
    `#graphql
    ${ORDER_FIELDS}
    query OneOrder($id: ID!) { order(id: $id) { ...AcctOrder } }`,
    { id: orderId },
  );
  const order = data?.order;
  if (!order || order.customer?.id !== customerId) {
    throw new HttpError(404, "We couldn't find that order.");
  }
  return order;
}

export async function getInvoiceOrder(admin: Admin, orderId: string) {
  const data = await gql(
    admin,
    `#graphql
    query InvoiceOrder($id: ID!) {
      shop { name email billingAddress { address1 address2 city province zip country } }
      order(id: $id) {
        id
        name
        processedAt
        customer { id displayName }
        email
        poNumber
        note
        displayFinancialStatus
        invoiceFields: metafield(namespace: "$app", key: "invoice_fields") { jsonValue }
        billingAddress { name company address1 address2 city province zip country }
        shippingAddress { name company address1 address2 city province zip country }
        lineItems(first: 100) {
          nodes {
            title
            variantTitle
            sku
            quantity
            originalUnitPriceSet { shopMoney { amount currencyCode } }
            discountedTotalSet { shopMoney { amount currencyCode } }
          }
        }
        subtotalPriceSet { shopMoney { amount currencyCode } }
        totalDiscountsSet { shopMoney { amount currencyCode } }
        totalShippingPriceSet { shopMoney { amount currencyCode } }
        totalTaxSet { shopMoney { amount currencyCode } }
        totalPriceSet { shopMoney { amount currencyCode } }
        taxLines { title rate priceSet { shopMoney { amount currencyCode } } }
      }
    }`,
    { id: orderId },
  );
  return data;
}

export async function cancelOrder(
  admin: Admin,
  orderId: string,
  opts: { restock: boolean; refund: boolean },
) {
  const data = await gql(
    admin,
    `#graphql
    mutation CustomerCancel($orderId: ID!, $restock: Boolean!, $refundMethod: OrderCancelRefundMethodInput) {
      orderCancel(
        orderId: $orderId
        reason: CUSTOMER
        restock: $restock
        notifyCustomer: true
        refundMethod: $refundMethod
        staffNote: "Cancelled by the customer from their account page"
      ) {
        job { id }
        orderCancelUserErrors { field message code }
      }
    }`,
    {
      orderId,
      restock: opts.restock,
      refundMethod: { originalPaymentMethodsRefund: opts.refund },
    },
  );
  const errs = data?.orderCancel?.orderCancelUserErrors ?? [];
  if (errs.length) throw new HttpError(400, errs[0].message);
}

export interface AddressChange {
  firstName?: string;
  lastName?: string;
  address1: string;
  address2?: string;
  city: string;
  zip: string;
  phone?: string;
}

// Shipping-address changes use API 2026-10, where Shopify recalculates the order's taxes for the new
// address (older versions kept the old tax lines). Our installed library predates 2026-10, so it only
// logs a "not supported" warning for this version; the request itself works.
// https://shopify.dev/changelog (Updating an order's shipping address recalculates taxes as of 2026-10)
const ADDRESS_API_VERSION = "2026-10";
export const TAX_CHANGED_TAG = "AccountCraft: tax changed";

type Money = { amount: string; currencyCode: string };
export type TaxChange = { direction: "up" | "down"; taxDifference: Money; balanceDue: Money } | null;

async function readOrderTotals(admin: Admin, orderId: string) {
  const data = await gql(
    admin,
    `#graphql
    query AddressTotals($id: ID!) {
      order(id: $id) {
        note
        totalTaxSet { shopMoney { amount currencyCode } }
        totalOutstandingSet { shopMoney { amount currencyCode } }
      }
    }`,
    { id: orderId },
    ADDRESS_API_VERSION,
  );
  const o = data?.order;
  return {
    note: (o?.note as string | null) ?? "",
    tax: Number(o?.totalTaxSet?.shopMoney?.amount ?? 0),
    outstanding: Number(o?.totalOutstandingSet?.shopMoney?.amount ?? 0),
    currency: (o?.totalTaxSet?.shopMoney?.currencyCode ?? o?.totalOutstandingSet?.shopMoney?.currencyCode ?? "") as string,
  };
}

const fmt = (n: number, currency: string) => `${Math.abs(n).toFixed(2)} ${currency}`.trim();

/** Merchant-facing order note, in the app's language when we have it. */
function taxNote(lang: string, up: boolean, diff: string, balance: string) {
  const date = new Date().toISOString().slice(0, 10);
  const L: Record<string, { up: string; down: string }> = {
    en: {
      up: `The customer changed the delivery address from their account. Tax at the new address is ${diff} higher, so the order now has a balance due of ${balance}. To collect it, send an invoice from this order. To absorb it, mark the order as paid.`,
      down: `The customer changed the delivery address from their account. Tax at the new address is ${diff} lower. You can refund the difference to the customer from this order.`,
    },
    fr: {
      up: `Le client a modifié l'adresse de livraison depuis son compte. La taxe à la nouvelle adresse est plus élevée de ${diff} : la commande a maintenant un solde dû de ${balance}. Pour l'encaisser, envoyez une facture depuis cette commande. Pour l'absorber, marquez la commande comme payée.`,
      down: `Le client a modifié l'adresse de livraison depuis son compte. La taxe à la nouvelle adresse est plus basse de ${diff}. Vous pouvez rembourser la différence au client depuis cette commande.`,
    },
    es: {
      up: `El cliente cambió la dirección de envío desde su cuenta. El impuesto en la nueva dirección es ${diff} más alto, así que el pedido tiene un saldo pendiente de ${balance}. Para cobrarlo, envía una factura desde este pedido. Para asumirlo, marca el pedido como pagado.`,
      down: `El cliente cambió la dirección de envío desde su cuenta. El impuesto en la nueva dirección es ${diff} más bajo. Puedes reembolsar la diferencia al cliente desde este pedido.`,
    },
    nl: {
      up: `De klant heeft het bezorgadres via het klantaccount gewijzigd. De belasting op het nieuwe adres is ${diff} hoger, dus de bestelling heeft nu een openstaand saldo van ${balance}. Stuur een factuur vanuit deze bestelling om het te innen, of markeer de bestelling als betaald om het zelf te dragen.`,
      down: `De klant heeft het bezorgadres via het klantaccount gewijzigd. De belasting op het nieuwe adres is ${diff} lager. Je kunt het verschil vanuit deze bestelling terugbetalen aan de klant.`,
    },
  };
  const t = L[lang] ?? L.en;
  return `[AccountCraft ${date}] ${up ? t.up : t.down}`;
}

export async function updateShippingAddress(admin: Admin, order: any, change: AddressChange, lang = "en"): Promise<TaxChange> {
  const current = order.shippingAddress || {};
  const before = await readOrderTotals(admin, order.id);

  const data = await gql(
    admin,
    `#graphql
    mutation CustomerAddress($input: OrderInput!) {
      orderUpdate(input: $input) {
        order { id }
        userErrors { field message }
      }
    }`,
    {
      input: {
        id: order.id,
        shippingAddress: {
          firstName: change.firstName ?? current.firstName,
          lastName: change.lastName ?? current.lastName,
          address1: change.address1,
          address2: change.address2 ?? "",
          city: change.city,
          zip: change.zip,
          phone: change.phone ?? current.phone,
          // Country and region stay the same so shipping rates don't change. Local taxes (e.g. US city
          // or ZIP rates) can still differ; Shopify recalculates them and we flag any difference below.
          countryCode: current.countryCodeV2,
          provinceCode: current.provinceCode,
        },
      },
    },
    ADDRESS_API_VERSION,
  );
  const errs = data?.orderUpdate?.userErrors ?? [];
  if (errs.length) throw new HttpError(400, errs[0].message);

  // The address is saved at this point. Flagging is best effort: never fail the customer's request over it.
  try {
    const after = await readOrderTotals(admin, order.id);
    const diff = Math.round((after.tax - before.tax) * 100) / 100;
    if (diff === 0) return null;

    const currency = after.currency || before.currency;
    const up = diff > 0;
    const note = taxNote(lang, up, fmt(diff, currency), fmt(after.outstanding, currency));
    const flag = await gql(
      admin,
      `#graphql
      mutation FlagTaxChange($id: ID!, $tags: [String!]!, $input: OrderInput!) {
        tagsAdd(id: $id, tags: $tags) { userErrors { message } }
        orderUpdate(input: $input) { userErrors { message } }
      }`,
      { id: order.id, tags: [TAX_CHANGED_TAG], input: { id: order.id, note: after.note ? `${after.note}\n\n${note}` : note } },
      ADDRESS_API_VERSION,
    );
    const flagErrs = [...(flag?.tagsAdd?.userErrors ?? []), ...(flag?.orderUpdate?.userErrors ?? [])];
    if (flagErrs.length) console.error(`Tax-change flag failed for ${order.id}: ${flagErrs[0].message}`);

    return {
      direction: up ? "up" : "down",
      taxDifference: { amount: Math.abs(diff).toFixed(2), currencyCode: currency },
      balanceDue: { amount: Math.max(after.outstanding, 0).toFixed(2), currencyCode: currency },
    };
  } catch (e) {
    console.error(`Tax-change check failed for ${order.id}`, e);
    return null;
  }
}

export async function getCustomerTags(admin: Admin, customerId: string): Promise<string[]> {
  const data = await gql(
    admin,
    `#graphql
    query CustomerTags($id: ID!) { customer(id: $id) { tags displayName email } }`,
    { id: customerId },
  );
  return data?.customer?.tags ?? [];
}

export async function getCustomerBasics(admin: Admin, customerId: string) {
  const data = await gql(
    admin,
    `#graphql
    query CustomerBasics($id: ID!) { customer(id: $id) { displayName defaultEmailAddress { emailAddress } } }`,
    { id: customerId },
  );
  return {
    name: data?.customer?.displayName as string | undefined,
    email: data?.customer?.defaultEmailAddress?.emailAddress as string | undefined,
  };
}
