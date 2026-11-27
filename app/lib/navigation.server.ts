// "Add to menu" and "Add to account pages" helpers (Admin API).
import { slotName } from "./slots";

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

// ---------------------------------------------------------------- customer account pages

type AppPage = { id: string; title: string; handle: string };

/** Finds the customer account page Shopify created for "AccountCraft page N". */
export async function findSlotPage(admin: Admin, slot: number): Promise<AppPage | null> {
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
  const pages: AppPage[] = (data?.customerAccountPages?.nodes ?? []).filter((n: any) => n?.id);
  const wantHandle = `account-page-${slot}`;
  return (
    pages.find((p) => p.handle === wantHandle || p.handle.endsWith(`-${wantHandle}`) || p.handle.endsWith(`/${wantHandle}`)) ??
    pages.find((p) => p.title === slotName(slot)) ??
    null
  );
}

// ---------------------------------------------------------------- menu

type MenuItemNode = {
  id: string;
  title: string;
  type: string;
  resourceId: string | null;
  url: string | null;
  tags: string[];
  items?: MenuItemNode[];
};

/** Menu items must be sent back in full when updating a menu. */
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

export type AddToMenuResult =
  | { status: "added" | "renamed" | "exists"; menuTitle: string }
  | { status: "page_not_found" | "menu_not_found"; menuTitle?: undefined };

/**
 * Adds (or renames) a menu item in the customer account menu that opens "AccountCraft page N",
 * titled with the merchant's page name.
 */
export async function addToCustomerMenu(admin: Admin, slot: number, title: string): Promise<AddToMenuResult> {
  const page = await findSlotPage(admin, slot);
  if (!page) return { status: "page_not_found" };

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
  const menus: { id: string; handle: string; title: string; items: MenuItemNode[] }[] = data?.menus?.nodes ?? [];
  const menu =
    menus.find((m) => m.handle === "customer-account-main-menu") ??
    menus.find((m) => /customer account/i.test(m.title)) ??
    menus.find((m) => m.items.some((i) => i.type === "CUSTOMER_ACCOUNT_PAGE"));
  if (!menu) return { status: "menu_not_found" };

  const existing = menu.items.find((i) => i.resourceId === page.id);
  if (existing && existing.title === title) return { status: "exists", menuTitle: menu.title };

  const items = menu.items.map((i) => (i.id === existing?.id ? { ...toUpdateInput(i), title } : toUpdateInput(i)));
  if (!existing) items.push({ title, type: "CUSTOMER_ACCOUNT_PAGE", resourceId: page.id, tags: [], items: [] });

  const result = await gql(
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
  const errs = result?.menuUpdate?.userErrors ?? [];
  if (errs.length) throw new Error(errs[0].message);
  return { status: existing ? "renamed" : "added", menuTitle: menu.title };
}

// ---------------------------------------------------------------- editor deep link

/**
 * Link that opens the checkout & accounts editor on the Apps tab, scrolled to the AccountCraft collection.
 * Falls back to the plain editor if the published configuration can't be read.
 */
export async function editorLink(admin: Admin): Promise<string> {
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
    if (numeric) return `extension:${COLLECTION_HANDLE}?checkoutProfileId=${numeric}`;
  } catch (e) {
    console.error("Could not read checkout & accounts configuration", e);
  }
  return "shopify:admin/settings/checkout";
}
