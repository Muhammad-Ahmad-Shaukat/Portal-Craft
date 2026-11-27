import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";
import { handle } from "../lib/storefront.server";
import { BLOCK_MAP } from "../lib/catalog";
import { hasPlan } from "../lib/plans";
import { allowedPageIds, MENU_SLOTS } from "../models/pages.server";

// Customers opening several account pages in a row reuse the same data for a few seconds
const pageCache = new Map<string, { at: number; pages: Awaited<ReturnType<typeof loadPages>> }>();
const PAGES_TTL_MS = 15_000;
const loadPages = (shop: string) => prisma.page.findMany({ where: { shop }, orderBy: { position: "asc" } });
async function cachedPages(shop: string) {
  const hit = pageCache.get(shop);
  if (hit && Date.now() - hit.at < PAGES_TTL_MS) return hit.pages;
  const pages = await loadPages(shop);
  pageCache.set(shop, { at: Date.now(), pages });
  return pages;
}

/**
 * GET /api/account?slot=N
 * Returns the page connected to menu link N ("AccountCraft page N"), plus links to the other live pages.
 */
export const loader = async ({ request }: LoaderFunctionArgs) =>
  handle(request, async ({ shop, plan }) => {
    const slot = Math.min(MENU_SLOTS, Math.max(1, Number(new URL(request.url).searchParams.get("slot")) || 1));
    const pages = await cachedPages(shop);
    const allowed = allowedPageIds(pages, plan);

    const page = pages.find((p) => p.position === slot) ?? null;
    const status = !page ? "unset" : !page.published ? "hidden" : !allowed.has(page.id) ? "plan" : "ok";

    const links = pages
      .filter((p) => p.position >= 1 && p.published && allowed.has(p.id))
      .map((p) => ({ slot: p.position, title: p.title }));

    return {
      slot,
      status,
      poweredBy: plan !== "pro",
      links,
      page: page
        ? {
            id: page.id,
            title: page.title,
            // Only send blocks when the page is actually shown, and only the ones this plan includes
            blocks:
              status === "ok"
                ? (Array.isArray(page.blocks) ? (page.blocks as any[]) : []).filter((b) => {
                    const def = BLOCK_MAP[b?.type];
                    return def && hasPlan(plan, def.minPlan);
                  })
                : [],
          }
        : null,
    };
  });

export const action = async ({ request }: ActionFunctionArgs) => loader({ request } as any);
