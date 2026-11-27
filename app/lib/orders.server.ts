import { HttpError } from "./storefront.server";

type Admin = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

async function gql<T = any>(admin: Admin, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await admin.graphql(query, { variables });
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
        customer { id }
        email
        displayFinancialStatus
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

export async function updateShippingAddress(admin: Admin, order: any, change: AddressChange) {
  const current = order.shippingAddress || {};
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
          // Country and region stay the same so shipping rates and taxes don't change
          countryCode: current.countryCodeV2,
          provinceCode: current.provinceCode,
        },
      },
    },
  );
  const errs = data?.orderUpdate?.userErrors ?? [];
  if (errs.length) throw new HttpError(400, errs[0].message);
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
