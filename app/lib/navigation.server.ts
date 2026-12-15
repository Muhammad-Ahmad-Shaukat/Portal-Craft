// Keeps the customer account menu in sync with AccountCraft pages, and builds the editor link.
import prisma from "../db.server";
import { allowedPageIds } from "../models/pages.server";
import { MENU_SLOTS } from "./slots";
import type { PlanId } from "./plans";
import type { T } from "../i18n/core";

type Admin = {
  graphql: (query: string, opts?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

async function gql<T = any>(admin: Admin, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await admin.graphql(query, { variables });
  const body: any = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data as T;
}

/** The editor extension collection that groups every AccountCraft extension (extensions/accountcraft-collection) */
export const COLLECTION_HANDLE = "accountcraft-pages";

// ---------------------------------------------------------------- AccountCraft pages known to Shopify

/** Maps menu link number → Shopify's customer account page id for "AccountCraft page N". */
async function appPagesBySlot(admin: Admin): Promise<Map<number, string>> {
  const data = await gql(
    admin,
    `#graphql
    query AcctAppPages {
      customerAccountPages(first: 100) {
        nodes {
          ... on CustomerAccountAppExtensionPage { id title handle }
        }
      }
    }`,
  );
  const map = new Map<number, string>();
  for (const n of data?.customerAccountPages?.nodes ?? []) {
    const m = /^AccountCraft page (\d+)$/.exec(n?.title ?? "");
    if (m && n.id) map.set(Number(m[1]), n.id);
  }
  return map;
}

// ---------------------------------------------------------------- menu sync

type MenuItemNode = {
  id: string;
  title: string;
  type: string;
  resourceId: string | null;
  url: string | null;
  tags: string[];
  items?: MenuItemNode[];
};

function toUpdateInput(item: MenuItemNode): Record<string, unknown> {
  return {
    id: item.id,
    title: item.title,
    type: item.type,
    ...(item.resourceId ? { resourceId: item.resourceId } : {}),
    ...(item.url && !item.resourceId ? { url: item.url } : {}),
    tags: item.tags ?? [],
    items: (item.items ?? []).map(toUpdateInput),
  };
}

export type SyncResult = {
  ok: boolean;
  menus: number;
  added: number;
  renamed: number;
  removed: number;
  /** Live pages Shopify doesn't know yet (the app version with that link isn't released) */
  missing: number;
  /** What went wrong; syncMessage turns it into text in the merchant's language */
  error?: "noPermission" | "failed";
};

/**
 * Makes every customer account menu show exactly the shop's live AccountCraft pages, with their real names.
 * - adds live pages that are missing (at the end of the menu)
 * - renames items (including Shopify's default "AccountCraft page N" label) to the page name
 * - removes items for links that have no live page
 * Items that don't point at AccountCraft pages are never touched.
 */
export async function syncCustomerMenus(admin: Admin, shop: string): Promise<SyncResult> {
  const result: SyncResult = { ok: true, menus: 0, added: 0, renamed: 0, removed: 0, missing: 0 };
  try {
    const [shopRow, pages, slotIds] = await Promise.all([
      prisma.shop.findUnique({ where: { shop } }),
      prisma.page.findMany({ where: { shop } }),
      appPagesBySlot(admin),
    ]);
    const allowed = allowedPageIds(pages, (shopRow?.plan ?? "free") as PlanId);
    const wanted = pages
      .filter((p) => p.published && allowed.has(p.id) && p.position >= 1 && p.position <= MENU_SLOTS)
      .sort((a, b) => a.position - b.position)
      .map((p) => ({ title: p.title, resourceId: slotIds.get(p.position) }));
    result.missing = wanted.filter((w) => !w.resourceId).length;
    const wantedById = new Map(wanted.filter((w) => w.resourceId).map((w) => [w.resourceId!, w.title]));
    const ours = new Set(slotIds.values());

    const data = await gql(
      admin,
      `#graphql
      query AcctMenus {
        menus(first: 50) {
          nodes {
            id
            handle
            title
            items {
              id title type resourceId url tags
              items {
                id title type resourceId url tags
                items { id title type resourceId url tags }
              }
            }
          }
        }
      }`,
    );
    // Shopify can keep copies of the customer account menu ("Store default: …"); update all of them
    const menus: { id: string; handle: string; title: string; items: MenuItemNode[] }[] = (data?.menus?.nodes ?? []).filter(
      (m: any) => String(m.handle).includes("customer-account-main-menu"),
    );
    result.menus = menus.length;

    for (const menu of menus) {
      const placed = new Set<string>();
      let changed = false;
      const items: Record<string, unknown>[] = [];
      for (const item of menu.items) {
        if (!item.resourceId || !ours.has(item.resourceId)) {
          items.push(toUpdateInput(item)); // not ours: keep as is
          continue;
        }
        const title = wantedById.get(item.resourceId);
        if (!title || placed.has(item.resourceId)) {
          changed = true; // link has no live page (or a duplicate): remove it
          result.removed++;
          continue;
        }
        placed.add(item.resourceId);
        if (item.title !== title) {
          changed = true;
          result.renamed++;
        }
        items.push({ ...toUpdateInput(item), title });
      }
      for (const [resourceId, title] of wantedById) {
        if (placed.has(resourceId)) continue;
        changed = true;
        result.added++;
        items.push({ title, type: "CUSTOMER_ACCOUNT_PAGE", resourceId, tags: [], items: [] });
      }
      if (!changed) continue;

      const res = await gql(
        admin,
        `#graphql
        mutation AcctMenuUpdate($id: ID!, $title: String!, $items: [MenuItemUpdateInput!]!) {
          menuUpdate(id: $id, title: $title, items: $items) {
            menu { id }
            userErrors { field message }
          }
        }`,
        { id: menu.id, title: menu.title, items },
      );
      const errs = res?.menuUpdate?.userErrors ?? [];
      if (errs.length) throw new Error(errs[0].message);
    }
  } catch (e: any) {
    console.error("Menu sync failed", e);
    result.ok = false;
    result.error = /access|scope|permission/i.test(String(e?.message))
      ? "noPermission"
      : "failed";
  }
  return result;
}

/** Short message for toasts after a page change. */
export function syncMessage(r: SyncResult, t: T): string | null {
  if (!r.ok) return r.error ? t(`menu.errors.${r.error}`) : null;
  const parts: string[] = [];
  if (r.added) parts.push(t("menu.added", { count: r.added }));
  if (r.renamed) parts.push(t("menu.renamed", { count: r.renamed }));
  if (r.removed) parts.push(t("menu.removed", { count: r.removed }));
  return parts.length ? t("menu.updated", { changes: parts.join(t("menu.listSeparator")) }) : null;
}

// ---------------------------------------------------------------- editor deep link

/**
 * Link that opens the checkout & accounts editor on the Apps tab, scrolled to the AccountCraft collection
 * (or to one extension, e.g. "account-delete"). Falls back to the plain editor if the configuration can't be read.
 */
export async function editorLink(admin: Admin, handle: string = COLLECTION_HANDLE): Promise<string> {
  try {
    const data = await gql(
      admin,
      `#graphql
      query AcctPublishedConfig {
        checkoutAndAccountsConfigurations(first: 20) {
          nodes { id isPublished }
        }
      }`,
    );
    const nodes: { id: string; isPublished: boolean }[] = data?.checkoutAndAccountsConfigurations?.nodes ?? [];
    const published = nodes.find((n) => n.isPublished) ?? nodes[0];
    const numeric = published?.id.split("/").pop();
    if (numeric) return `extension:${handle}?checkoutProfileId=${numeric}`;
  } catch (e) {
    console.error("Could not read checkout & accounts configuration", e);
  }
  return "shopify:admin/settings/checkout";
}
