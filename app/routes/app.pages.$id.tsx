import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useBlocker, useFetcher, useLoaderData, useNavigate, useSearchParams } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  Icon,
  InlineGrid,
  InlineStack,
  Layout,
  Modal,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { LockIcon } from "@shopify/polaris-icons";
import { SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { syncCustomerMenus, syncMessage } from "../lib/navigation.server";
import { makeT } from "../i18n/core";
import { adminLang } from "../i18n/server";
import { useT } from "../i18n/react";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { allowedPageIds, sanitizeBlocks, setSlot, uniqueSlug } from "../models/pages.server";
import { MENU_SLOTS, slotName } from "../lib/slots";
import {
  categoryName,
  localizedBlockMap,
  localizedBlocks,
  newLocalizedBlock,
  type Block,
  type BlockCategory,
} from "../lib/catalog";
import { PLANS, hasPlan, type PlanId } from "../lib/plans";
import { BlockFields } from "../components/BlockFields";
import { PageCanvas } from "../components/PageCanvas";
import { AccountSetupCard } from "../components/AccountSetupCard";
import { iconFor } from "../components/icons";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const [shopRow, page, others] = await Promise.all([
    getShop(session.shop),
    prisma.page.findFirst({ where: { id: params.id, shop: session.shop } }),
    prisma.page.findMany({
      where: { shop: session.shop, NOT: { id: params.id } },
      select: { id: true, title: true, position: true, published: true, createdAt: true },
      orderBy: { position: "asc" },
    }),
  ]);
  if (!page) throw new Response(makeT(adminLang(request, shopRow))("editor.notFound"), { status: 404 });
  const plan = shopRow.plan as PlanId;
  const allowed = allowedPageIds([...others, page], plan);
  return json({
    plan,
    overLimit: !allowed.has(page.id),
    // Same rule customers get: shortcuts only to live pages that have a menu link and are inside the plan
    otherPages: others.filter((o) => o.published && o.position >= 1 && allowed.has(o.id)).map((o) => o.title),
    // Which page currently uses each menu link (for the "Menu link" picker)
    slotOwners: Object.fromEntries(others.filter((o) => o.position >= 1).map((o) => [o.position, o.title])) as Record<string, string>,
    page: {
      id: page.id,
      title: page.title,
      slug: page.slug,
      published: page.published,
      slot: page.position,
      blocks: (Array.isArray(page.blocks) ? page.blocks : []) as unknown as Block[],
    },
  });
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  const t = makeT(adminLang(request, await getShop(shop)));
  const existing = await prisma.page.findFirst({ where: { id: params.id, shop } });
  if (!existing) return json({ error: t("editor.notFound") }, { status: 404 });
  const body = await request.json();
  const title = String(body.title || "").trim().slice(0, 60) || t("editor.untitled");
  try {
    const slug = await uniqueSlug(shop, String(body.slug || title), existing.id);
    await prisma.page.update({
      where: { id: existing.id },
      data: {
        title,
        slug,
        published: Boolean(body.published),
        blocks: sanitizeBlocks(body.blocks) as any,
      },
    });
    // Changing the menu link swaps with whichever page had it
    await setSlot(shop, existing.id, Math.max(0, Math.min(MENU_SLOTS, Number(body.slot) || 0)));
    // Keep the customer account menu in step with this page (name, live/hidden, menu link)
    const menu = await syncCustomerMenus(admin, shop);
    return json({ ok: true, slug, menuMessage: syncMessage(menu, t) });
  } catch (e) {
    console.error("Page save failed", e);
    // Keep the merchant's draft on screen instead of replacing the editor with an error page
    return json({ error: t("editor.saveFailed") }, { status: 500 });
  }
};

type Draft = {
  title: string;
  slug: string;
  published: boolean;
  slot: number;
  blocks: Block[];
};

const CATEGORIES: BlockCategory[] = ["Content", "Orders", "Customer engagement"];

/** Puts React nodes (e.g. bold labels) into a translated sentence's {placeholders} */
function withParts(text: string, parts: Record<string, ReactNode>) {
  return text.split(/\{(\w+)\}/).map((piece, i) => <Fragment key={i}>{i % 2 ? (parts[piece] ?? `{${piece}}`) : piece}</Fragment>);
}

export default function PageEditor() {
  const { page, plan, otherPages, slotOwners, overLimit } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ ok?: boolean; slug?: string; error?: string; menuMessage?: string | null }>();
  const shopify = useAppBridge();
  const navigate = useNavigate();
  const { t, lang } = useT();
  const blockMap = useMemo(() => localizedBlockMap(lang), [lang]);
  const blockList = useMemo(() => localizedBlocks(lang), [lang]);
  const [params, setParams] = useSearchParams();
  const initial: Draft = useMemo(
    () => ({
      title: page.title,
      slug: page.slug,
      published: page.published,
      slot: page.slot,
      blocks: page.blocks,
    }),
    [page],
  );
  const [draft, setDraft] = useState<Draft>(initial);
  const [saved, setSaved] = useState<Draft>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ open: boolean; at: number }>({ open: false, at: 0 });
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const saving = fetcher.state !== "idle";
  // The exact draft that was sent, so edits typed while saving stay "unsaved"
  const submitted = useRef<Draft | null>(null);
  const handled = useRef<unknown>(null);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (fetcher.data.ok && submitted.current) {
      const slug = fetcher.data.slug ?? submitted.current.slug;
      setSaved({ ...submitted.current, slug });
      setDraft((d) => ({ ...d, slug }));
      shopify.toast.show(
        fetcher.data.menuMessage ? t("editor.toast.savedWithMenu", { menu: fetcher.data.menuMessage }) : t("editor.toast.saved"),
      );
    }
  }, [fetcher.state, fetcher.data, shopify, t]);

  const save = useCallback(() => {
    submitted.current = draft;
    fetcher.submit(JSON.stringify(draft), { method: "post", encType: "application/json" });
  }, [draft, fetcher]);

  const discard = () => setDraft(saved);

  // Ask before leaving the editor with unsaved changes
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);

  const updateBlock = (id: string, settings: Record<string, any>) =>
    setDraft((d) => ({ ...d, blocks: d.blocks.map((b) => (b.id === id ? { ...b, settings } : b)) }));

  const move = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      const blocks = [...d.blocks];
      const j = i + dir;
      if (j < 0 || j >= blocks.length) return d;
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      return { ...d, blocks };
    });

  const remove = (id: string) => {
    const index = draft.blocks.findIndex((b) => b.id === id);
    const removed = draft.blocks[index];
    if (!removed) return;
    setDraft((d) => ({ ...d, blocks: d.blocks.filter((b) => b.id !== id) }));
    shopify.toast.show(t("editor.toast.blockRemoved", { block: blockMap[removed.type]?.name ?? t("editor.block") }), {
      action: t("editor.toast.undo"),
      duration: 6000,
      onAction: () =>
        setDraft((d) => {
          if (d.blocks.some((b) => b.id === removed.id)) return d;
          const blocks = [...d.blocks];
          blocks.splice(Math.min(index, blocks.length), 0, removed);
          return { ...d, blocks };
        }),
    });
  };

  const duplicate = (i: number) =>
    setDraft((d) => {
      const copy = { ...JSON.parse(JSON.stringify(d.blocks[i])), id: Math.random().toString(36).slice(2, 10) };
      const blocks = [...d.blocks];
      blocks.splice(i + 1, 0, copy);
      setSelected(copy.id);
      return { ...d, blocks };
    });

  const add = (type: string) => {
    const b = newLocalizedBlock(type, lang);
    setDraft((d) => {
      const blocks = [...d.blocks];
      blocks.splice(picker.at, 0, b);
      return { ...d, blocks };
    });
    setSelected(b.id);
    setPicker({ open: false, at: 0 });
  };

  const justCreated = params.get("created") === "1";
  const selectedBlock = draft.blocks.find((b) => b.id === selected) ?? null;
  const selectedDef = selectedBlock ? blockMap[selectedBlock.type] : null;
  const limit = PLANS[plan].maxPages;
  const slotCount = Math.min(MENU_SLOTS, Number.isFinite(limit) ? limit : MENU_SLOTS);
  const menuLinkOptions = [
    // Based on the saved link, so the page's own link never disappears from the list
    ...Array.from({ length: Math.max(slotCount, page.slot) }, (_, i) => {
      const n = i + 1;
      const owner = slotOwners[String(n)];
      const link = slotName(n);
      const label = owner
        ? t("editor.menuLink.swap", { link, owner })
        : n === page.slot
          ? t("editor.menuLink.current", { link })
          : t("editor.menuLink.free", { link });
      return { label, value: String(n) };
    }),
    { label: t("editor.menuLink.none"), value: "0" },
  ];

  return (
    <Page
      title={draft.title || t("editor.untitled")}
      titleMetadata={
        overLimit ? (
          <Badge tone="critical">{t("editor.badge.overLimit")}</Badge>
        ) : saved.published ? (
          <Badge tone="success">{t("editor.badge.live")}</Badge>
        ) : (
          <Badge>{t("editor.badge.hidden")}</Badge>
        )
      }
      backAction={{ content: t("editor.back"), onAction: () => navigate("/app/pages") }}
      primaryAction={{ content: t("common.save"), onAction: save, loading: saving, disabled: !dirty }}
    >
      <Modal
        open={blocker.state === "blocked"}
        onClose={() => blocker.reset?.()}
        title={t("editor.leave.title")}
        primaryAction={{ content: t("editor.leave.leave"), destructive: true, onAction: () => blocker.proceed?.() }}
        secondaryActions={[{ content: t("editor.leave.stay"), onAction: () => blocker.reset?.() }]}
      >
        <Modal.Section>
          <Text as="p">{t("editor.leave.body")}</Text>
        </Modal.Section>
      </Modal>
      <SaveBar id="page-editor-save-bar" open={dirty}>
        <button variant="primary" onClick={save} loading={saving ? "" : undefined}></button>
        <button onClick={discard}></button>
      </SaveBar>

      <BlockStack gap="400">
        {justCreated ? (
          <Banner
            tone="success"
            title={t("editor.created.title")}
            onDismiss={() => {
              params.delete("created");
              setParams(params, { replace: true });
            }}
          >
            <p>
              {withParts(t("editor.created.body"), {
                save: <strong>{t("common.save")}</strong>,
                addPages: <strong>{t("editor.created.addPages")}</strong>,
                addMenu: <strong>{t("editor.created.addMenu")}</strong>,
              })}
            </p>
          </Banner>
        ) : null}
        {fetcher.data?.error && !saving ? (
          <Banner tone="critical">
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}
        {overLimit ? (
          <Banner
            tone="warning"
            title={t("editor.overLimit.title")}
            action={{ content: t("common.seePlans"), url: "/app/plans" }}
          >
            <p>{t("editor.overLimit.body", { plan: PLANS[plan].name, max: PLANS[plan].maxPages })}</p>
          </Banner>
        ) : null}

        <Layout>
          <Layout.Section>
            <PageCanvas
              title={draft.title}
              blocks={draft.blocks}
              selectedId={selected}
              plan={plan}
              otherPages={otherPages}
              onSelect={setSelected}
              onMove={move}
              onDuplicate={duplicate}
              onRemove={remove}
              onInsert={(at) => setPicker({ open: true, at })}
            />
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <div style={{ position: "sticky", top: 16 }}>
              {selectedBlock ? (
                <Card>
                  <BlockStack gap="300">
                    <InlineStack align="space-between" blockAlign="center" wrap={false}>
                      <InlineStack gap="200" blockAlign="center" wrap={false}>
                        <Box background="bg-fill-info-secondary" borderRadius="200" padding="150">
                          <Icon source={iconFor(selectedDef?.icon ?? "page")} tone="info" />
                        </Box>
                        <Text as="h2" variant="headingMd">
                          {selectedDef?.name ?? t("editor.block")}
                        </Text>
                      </InlineStack>
                      <Button onClick={() => setSelected(null)}>{t("common.done")}</Button>
                    </InlineStack>
                    {selectedDef && !hasPlan(plan, selectedDef.minPlan) ? (
                      <Banner tone="warning" action={{ content: t("common.upgrade"), url: "/app/plans" }}>
                        <p>{t("editor.lockedBlock")}</p>
                      </Banner>
                    ) : null}
                    {selectedBlock.type === "deals" ? (
                      <Banner tone="info" action={{ content: t("editor.deals.action"), url: "/app/deals" }}>
                        <p>{t("editor.deals.body")}</p>
                      </Banner>
                    ) : null}
                    {selectedBlock.type === "order_changes" ? (
                      <Banner tone="info" action={{ content: t("editor.orderChanges.action"), url: "/app/settings" }}>
                        <p>{t("editor.orderChanges.body")}</p>
                      </Banner>
                    ) : null}
                    <BlockFields block={selectedBlock} onChange={(s) => updateBlock(selectedBlock.id, s)} />
                  </BlockStack>
                </Card>
              ) : (
                <BlockStack gap="400">
                  <Card>
                    <BlockStack gap="300">
                      <Text as="h2" variant="headingMd">
                        {t("editor.settings.title")}
                      </Text>
                      <TextField
                        label={t("editor.settings.name")}
                        helpText={t("editor.settings.nameHelp")}
                        value={draft.title}
                        onChange={(title) => setDraft((d) => ({ ...d, title }))}
                        autoComplete="off"
                        maxLength={60}
                      />
                      <Select
                        label={t("editor.menuLink.label")}
                        options={menuLinkOptions}
                        value={String(draft.slot)}
                        onChange={(v) => setDraft((d) => ({ ...d, slot: Number(v) }))}
                        helpText={draft.slot ? undefined : t("editor.menuLink.noneHelp")}
                      />
                      <Checkbox
                        label={t("editor.settings.live")}
                        checked={draft.published}
                        onChange={(published) => setDraft((d) => ({ ...d, published }))}
                      />
                    </BlockStack>
                  </Card>
                  <AccountSetupCard compact />
                  <Text as="p" tone="subdued" variant="bodySm" alignment="center">
                    {t("editor.tip")}
                  </Text>
                </BlockStack>
              )}
            </div>
          </Layout.Section>
        </Layout>
      </BlockStack>

      <Modal open={picker.open} onClose={() => setPicker({ open: false, at: 0 })} title={t("editor.addBlock")} size="large">
        {CATEGORIES.map((cat) => (
          <Modal.Section key={cat}>
            <BlockStack gap="300">
              <Text as="h3" variant="headingSm">
                {categoryName(cat, lang)}
              </Text>
              <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="300">
                {blockList.filter((b) => b.category === cat).map((b) => {
                  const locked = !hasPlan(plan, b.minPlan);
                  return (
                    <button
                      key={b.type}
                      type="button"
                      onClick={() => (locked ? navigate("/app/plans") : add(b.type))}
                      style={{ all: "unset", cursor: "pointer", display: "block", textAlign: "left" }}
                    >
                      <Box padding="300" borderRadius="300" borderWidth="025" borderColor="border" minHeight="100%">
                        <InlineStack gap="300" wrap={false} blockAlign="start">
                          <Box background={locked ? "bg-fill-secondary" : "bg-fill-info-secondary"} borderRadius="200" padding="150">
                            <Icon source={locked ? LockIcon : iconFor(b.icon)} tone={locked ? "subdued" : "info"} />
                          </Box>
                          <BlockStack gap="050">
                            <InlineStack gap="150" blockAlign="center">
                              <Text as="span" variant="headingSm">
                                {b.name}
                              </Text>
                              {locked ? <Badge size="small">{PLANS[b.minPlan].name}</Badge> : null}
                            </InlineStack>
                            <Text as="span" variant="bodySm" tone="subdued">
                              {b.description}
                            </Text>
                          </BlockStack>
                        </InlineStack>
                      </Box>
                    </button>
                  );
                })}
              </InlineGrid>
            </BlockStack>
          </Modal.Section>
        ))}
      </Modal>
    </Page>
  );
}
