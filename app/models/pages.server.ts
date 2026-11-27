import { MENU_SLOTS } from "../lib/slots";
import prisma from "../db.server";
import { blocksFromTemplate, slugify, TEMPLATES, BLOCK_MAP, type Block } from "../lib/catalog";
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

export async function createPage(shop: string, plan: PlanId, templateId: string | null, preferredSlot = 0) {
  const count = await prisma.page.count({ where: { shop } });
  if (count >= PLANS[plan].maxPages) {
    throw new LimitError(
      `Your ${PLANS[plan].name} plan includes ${PLANS[plan].maxPages} pages. Upgrade to add more.`,
    );
  }
  const template = templateId ? TEMPLATES.find((t) => t.id === templateId) : null;
  if (template && !hasPlan(plan, template.minPlan)) {
    throw new LimitError(`The “${template.name}” template needs the ${PLANS[template.minPlan].name} plan.`);
  }
  const title = template?.title ?? "New page";
  const page = await prisma.page.create({
    data: {
      shop,
      title,
      slug: await uniqueSlug(shop, template?.slug ?? title),
      template: template?.id ?? null,
      blocks: (template ? blocksFromTemplate(template) : []) as any,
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
      settings: JSON.parse(JSON.stringify(b.settings ?? {}, (_k, v) => (typeof v === "string" ? v.slice(0, 4000) : v))),
    }));
}
