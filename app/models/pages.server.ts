import { MENU_SLOTS } from "../lib/slots";
import prisma from "../db.server";
import { localizedTemplateBlocks, localizeTemplate, slugify, TEMPLATES, BLOCK_MAP, TABLE_LIMITS, type Block } from "../lib/catalog";
import { makeT, type Lang } from "../i18n/core";
import { adminLang } from "../i18n/server";
import { hasPlan, PLANS, type PlanId } from "../lib/plans";

export class LimitError extends Error {}

export async function uniqueSlug(shop: string, base: string, excludeId?: string) {
  const root = slugify(base);
  let slug = root;
  for (let i = 2; i < 100; i++) {
    const clash = await prisma.page.findFirst({
      where: { shop, slug, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    if (!clash) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/**
 * Creates a page from a template (or blank). Text is created in the merchant's language:
 * pass the language, or the admin request to work it out from the shop's settings.
 */
export async function createPage(
  shop: string,
  plan: PlanId,
  templateId: string | null,
  preferredSlot = 0,
  langOrRequest: Lang | Request = "en",
) {
  const lang =
    typeof langOrRequest === "string"
      ? langOrRequest
      : adminLang(langOrRequest, await prisma.shop.findUnique({ where: { shop }, select: { language: true } }));
  const t = makeT(lang);
  const count = await prisma.page.count({ where: { shop } });
  if (count >= PLANS[plan].maxPages) {
    throw new LimitError(t("pages.limit.pages", { plan: PLANS[plan].name, max: PLANS[plan].maxPages }));
  }
  const template = templateId ? TEMPLATES.find((tpl) => tpl.id === templateId) : null;
  const localized = template ? localizeTemplate(template, lang) : null;
  if (template && localized && !hasPlan(plan, template.minPlan)) {
    throw new LimitError(t("pages.limit.template", { template: localized.name, plan: PLANS[template.minPlan].name }));
  }
  const title = localized?.title ?? t("pages.newPageTitle");
  const page = await prisma.page.create({
    data: {
      shop,
      title,
      slug: await uniqueSlug(shop, template?.slug ?? title),
      template: template?.id ?? null,
      blocks: (template ? localizedTemplateBlocks(template, lang) : []) as any,
      position: await pickSlot(shop, preferredSlot),
    },
  });
  return page;
}

// ---------------------------------------------------------------- menu links
//
// Each page is connected to one "menu link" extension: "AccountCraft page 1" … "AccountCraft page 10".
// The link number is stored in Page.position (1–10). 0 means the page has no menu link.
// Numbers stay the same when other pages are deleted, so existing menu items keep working.

export { MENU_SLOTS, slotName } from "../lib/slots";

/** Use the requested menu link if it is free, otherwise the first free one. */
async function pickSlot(shop: string, preferred: number) {
  if (preferred >= 1 && preferred <= MENU_SLOTS) {
    const taken = await prisma.page.findFirst({ where: { shop, position: preferred }, select: { id: true } });
    if (!taken) return preferred;
  }
  return firstFreeSlot(shop);
}

export async function firstFreeSlot(shop: string, excludeId?: string): Promise<number> {
  const used = await prisma.page.findMany({
    where: { shop, position: { gte: 1, lte: MENU_SLOTS }, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
    select: { position: true },
  });
  const taken = new Set(used.map((u) => u.position));
  for (let n = 1; n <= MENU_SLOTS; n++) if (!taken.has(n)) return n;
  return 0;
}

/** Repairs pages created before menu links existed (position 0 or duplicates). */
export async function ensureSlots(shop: string) {
  const pages = await prisma.page.findMany({ where: { shop }, orderBy: { createdAt: "asc" } });
  const taken = new Set<number>();
  const needsSlot = [];
  for (const p of pages) {
    if (p.position >= 1 && p.position <= MENU_SLOTS && !taken.has(p.position)) taken.add(p.position);
    else needsSlot.push(p);
  }
  for (const p of needsSlot) {
    let free = 0;
    for (let n = 1; n <= MENU_SLOTS; n++) {
      if (!taken.has(n)) {
        free = n;
        break;
      }
    }
    if (free) taken.add(free);
    if (p.position !== free) await prisma.page.update({ where: { id: p.id }, data: { position: free } });
  }
}

/** Connects a page to menu link `slot`. If another page had it, the two swap. */
export async function setSlot(shop: string, pageId: string, slot: number) {
  const page = await prisma.page.findFirst({ where: { id: pageId, shop } });
  if (!page || slot < 0 || slot > MENU_SLOTS || page.position === slot) return;
  const other = slot ? await prisma.page.findFirst({ where: { shop, position: slot, NOT: { id: pageId } } }) : null;
  await prisma.$transaction([
    ...(other ? [prisma.page.update({ where: { id: other.id }, data: { position: page.position } })] : []),
    prisma.page.update({ where: { id: page.id }, data: { position: slot } }),
  ]);
}

/** Pages the current plan allows (oldest first), e.g. the first 2 on Basic. */
export function allowedPageIds(pages: { id: string; createdAt: Date | string }[], plan: PlanId) {
  const limit = PLANS[plan].maxPages;
  const sorted = [...pages].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
  return new Set((Number.isFinite(limit) ? sorted.slice(0, limit) : sorted).map((p) => p.id));
}

/** Removes unknown block types and trims oversized values before saving. */
export function sanitizeBlocks(input: unknown): Block[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((b) => b && typeof b === "object" && BLOCK_MAP[(b as any).type])
    .slice(0, 40)
    .map((b: any) => ({
      id: String(b.id || Math.random().toString(36).slice(2, 10)).slice(0, 20),
      type: String(b.type),
      settings: cleanSettings(String(b.type), JSON.parse(JSON.stringify(b.settings ?? {}, (_k, v) => (typeof v === "string" ? v.slice(0, 4000) : v)))),
    }));
}

/** Extra limits for blocks with structured settings */
function cleanSettings(type: string, settings: Record<string, any>) {
  if (type === "table") {
    const t = settings.table ?? {};
    const cols = (Array.isArray(t.columns) ? t.columns : []).slice(0, TABLE_LIMITS.columns).map((c: unknown) => String(c ?? "").slice(0, TABLE_LIMITS.cell));
    const rows = (Array.isArray(t.rows) ? t.rows : []).slice(0, TABLE_LIMITS.rows).map((r: unknown) =>
      cols.map((_: string, i: number) => String((Array.isArray(r) ? r[i] : "") ?? "").slice(0, TABLE_LIMITS.cell)),
    );
    settings.table = { columns: cols, rows };
  }
  return settings;
}
