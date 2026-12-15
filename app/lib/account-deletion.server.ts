import prisma from "../db.server";
import {
  DEFAULT_DELETION_SETTINGS,
  OPEN_FULFILLMENT,
  cleanDeletionSettings,
  type DeletionSettings,
} from "./account-deletion";

type Admin = {
  graphql: (
    query: string,
    opts?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

async function gql(
  admin: Admin,
  query: string,
  variables: Record<string, unknown>,
) {
  const res = await admin.graphql(query, { variables });
  const json: any = await res.json();
  if (json?.errors?.length)
    throw new Error(json.errors.map((e: any) => e.message).join("; "));
  return json.data;
}

// ---------- settings ----------

// Customers open their Profile page often; the settings change rarely
const cache = new Map<string, { at: number; settings: DeletionSettings }>();
const TTL_MS = 15_000;

export async function getDeletionSettings(
  shop: string,
): Promise<DeletionSettings> {
  const hit = cache.get(shop);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.settings;
  const row = await prisma.accountDeletionSettings.findUnique({
    where: { shop },
  });
  const settings = row
    ? cleanDeletionSettings(row)
    : { ...DEFAULT_DELETION_SETTINGS };
  cache.set(shop, { at: Date.now(), settings });
  return settings;
}

export async function saveDeletionSettings(
  shop: string,
  input: unknown,
): Promise<DeletionSettings> {
  const s = cleanDeletionSettings(input);
  await prisma.accountDeletionSettings.upsert({
    where: { shop },
    create: { shop, ...s },
    update: s,
  });
  cache.delete(shop);
  return s;
}

// ---------- Shopify ----------

const CHECK = `#graphql
  query AccountDeletionCheck($id: ID!) {
    customer(id: $id) {
      id
      displayName
      defaultEmailAddress { emailAddress }
      companyContactProfiles { id }
      orders(first: 25, sortKey: CREATED_AT, reverse: true) {
        nodes { id name cancelledAt closed displayFulfillmentStatus }
      }
    }
  }`;

export type CustomerCheck = {
  name: string | null;
  email: string | null;
  /** Belongs to a B2B company */
  isB2b: boolean;
  /** Names of orders still on their way, e.g. ["#1004"] */
  openOrders: string[];
};

/** What we need to know before accepting a request. Checks the customer's 25 most recent orders. */
export async function checkCustomer(
  admin: Admin,
  customerId: string,
): Promise<CustomerCheck> {
  const data = await gql(admin, CHECK, { id: customerId });
  const c = data?.customer;
  if (!c) return { name: null, email: null, isB2b: false, openOrders: [] };
  const openOrders = (c.orders?.nodes ?? [])
    .filter(
      (o: any) =>
        !o.cancelledAt &&
        !o.closed &&
        OPEN_FULFILLMENT.has(String(o.displayFulfillmentStatus)),
    )
    .map((o: any) => String(o.name));
  return {
    name: c.displayName || null,
    email: c.defaultEmailAddress?.emailAddress || null,
    isB2b: (c.companyContactProfiles ?? []).length > 0,
    openOrders,
  };
}

const ERASE = `#graphql
  mutation AccountErasureRequest($customerId: ID!) {
    customerRequestDataErasure(customerId: $customerId) {
      customerId
      userErrors { code field message }
    }
  }`;

const CANCEL = `#graphql
  mutation AccountErasureCancel($customerId: ID!) {
    customerCancelDataErasure(customerId: $customerId) {
      customerId
      userErrors { code field message }
    }
  }`;

/** Asks Shopify to erase the customer's personal data. Returns null on success, or Shopify's reason. */
export async function requestErasure(
  admin: Admin,
  customerId: string,
): Promise<string | null> {
  try {
    const data = await gql(admin, ERASE, { customerId });
    const errs = data?.customerRequestDataErasure?.userErrors ?? [];
    return errs.length ? errs.map((e: any) => e.message).join("; ") : null;
  } catch (e: any) {
    // Usually a missing permission (write_customer_data_erasure) the merchant hasn't approved yet
    return String(e?.message || e);
  }
}

/** Stops an erasure Shopify hasn't done yet. "Not scheduled" counts as done. */
export async function cancelErasure(
  admin: Admin,
  customerId: string,
): Promise<string | null> {
  try {
    const data = await gql(admin, CANCEL, { customerId });
    const errs = (data?.customerCancelDataErasure?.userErrors ?? []).filter(
      (e: any) => e.code !== "NOT_BEING_ERASED",
    );
    return errs.length ? errs.map((e: any) => e.message).join("; ") : null;
  } catch (e: any) {
    return String(e?.message || e);
  }
}

// ---------- requests ----------

/** The customer's latest request that's still in play: waiting (pending, or failed and waiting for the merchant) or being erased */
export function activeRequest(shop: string, customerId: string) {
  return prisma.accountDeletion.findFirst({
    where: {
      shop,
      customerId,
      status: { in: ["pending", "failed", "erasing"] },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Merchant approves: Shopify starts erasing. Returns an error message, or null when it worked. */
export async function approveRequest(
  admin: Admin,
  shop: string,
  id: string,
): Promise<string | null> {
  const r = await prisma.accountDeletion.findFirst({ where: { id, shop } });
  if (!r || (r.status !== "pending" && r.status !== "failed"))
    return "not_found";
  const problem = await requestErasure(admin, r.customerId);
  await prisma.accountDeletion.update({
    where: { id },
    data: problem
      ? { status: "failed", note: problem.slice(0, 500), decidedAt: new Date() }
      : { status: "erasing", note: "", decidedAt: new Date() },
  });
  return problem;
}

export async function declineRequest(shop: string, id: string) {
  const n = await prisma.accountDeletion.updateMany({
    where: { id, shop, status: { in: ["pending", "failed"] } },
    data: { status: "declined", decidedAt: new Date() },
  });
  return n.count > 0;
}

/** Merchant stops an erasure that was already sent to Shopify (only works before Shopify has done it) */
export async function cancelRequest(
  admin: Admin,
  shop: string,
  id: string,
): Promise<string | null> {
  const r = await prisma.accountDeletion.findFirst({
    where: { id, shop, status: "erasing" },
  });
  if (!r) return "not_found";
  const problem = await cancelErasure(admin, r.customerId);
  if (!problem) {
    await prisma.accountDeletion.update({
      where: { id },
      data: { status: "cancelled", decidedAt: new Date() },
    });
  }
  return problem;
}
