import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useBlocker, useFetcher, useLoaderData, useNavigate, useSearchParams } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Layout,
  Modal,
  Page,
  Select,
  Text,
  TextField,
  Tooltip,
} from "@shopify/polaris";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DeleteIcon,
  DuplicateIcon,
  LockIcon,
  PlusIcon,
} from "@shopify/polaris-icons";
import { SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { allowedPageIds, sanitizeBlocks, setSlot, uniqueSlug } from "../models/pages.server";
import { MENU_SLOTS, slotName } from "../lib/slots";
import { BLOCKS, BLOCK_MAP, newBlock, type Block, type BlockCategory } from "../lib/catalog";
import { PLANS, hasPlan, type PlanId } from "../lib/plans";
import { BlockFields } from "../components/BlockFields";
import { PagePreview } from "../components/PagePreview";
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
  if (!page) throw new Response("Page not found", { status: 404 });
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
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const existing = await prisma.page.findFirst({ where: { id: params.id, shop } });
  if (!existing) return json({ error: "Page not found" }, { status: 404 });
  const body = await request.json();
  const title = String(body.title || "").trim().slice(0, 60) || "Untitled page";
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
    return json({ ok: true, slug });
  } catch (e) {
    console.error("Page save failed", e);
    // Keep the merchant's draft on screen instead of replacing the editor with an error page
    return json({ error: "We couldn't save your changes. Please try again." }, { status: 500 });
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

function summary(b: Block): string {
  const s = b.settings || {};
  const t = s.title || s.text || s.label || "";
  return String(t).slice(0, 60);
}

export default function PageEditor() {
  const { page, plan, otherPages, slotOwners, overLimit } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ ok?: boolean; slug?: string; error?: string }>();
  const shopify = useAppBridge();
  const navigate = useNavigate();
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
  const [selected, setSelected] = useState<string | null>(page.blocks[0]?.id ?? null);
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
      shopify.toast.show("Page saved");
    }
  }, [fetcher.state, fetcher.data, shopify]);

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
    shopify.toast.show(`${BLOCK_MAP[removed.type]?.name ?? "Block"} removed`, {
      action: "Undo",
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
    const b = newBlock(type);
    setDraft((d) => {
      const blocks = [...d.blocks];
      blocks.splice(picker.at, 0, b);
      return { ...d, blocks };
    });
    setSelected(b.id);
    setPicker({ open: false, at: 0 });
  };

  const justCreated = params.get("created") === "1";
  const limit = PLANS[plan].maxPages;
  const slotCount = Math.min(MENU_SLOTS, Number.isFinite(limit) ? limit : MENU_SLOTS);
  const menuLinkOptions = [
    // Based on the saved link, so the page's own link never disappears from the list
    ...Array.from({ length: Math.max(slotCount, page.slot) }, (_, i) => {
      const n = i + 1;
      const owner = slotOwners[String(n)];
      const label = owner
        ? `${slotName(n)} — swap with “${owner}”`
        : n === page.slot
          ? `${slotName(n)} (current)`
          : `${slotName(n)} — free`;
      return { label, value: String(n) };
    }),
    { label: "No menu link (customers can't open this page)", value: "0" },
  ];

  return (
    <Page
      title={draft.title || "Untitled page"}
      titleMetadata={
        overLimit ? (
          <Badge tone="critical">Over plan limit</Badge>
        ) : saved.published ? (
          <Badge tone="success">Live</Badge>
        ) : (
          <Badge>Hidden</Badge>
        )
      }
      backAction={{ content: "Account pages", onAction: () => navigate("/app/pages") }}
      primaryAction={{ content: "Save", onAction: save, loading: saving, disabled: !dirty }}
    >
      <Modal
        open={blocker.state === "blocked"}
        onClose={() => blocker.reset?.()}
        title="Leave without saving?"
        primaryAction={{ content: "Leave and lose changes", destructive: true, onAction: () => blocker.proceed?.() }}
        secondaryActions={[{ content: "Stay and keep editing", onAction: () => blocker.reset?.() }]}
      >
        <Modal.Section>
          <Text as="p">You have changes on this page that aren't saved yet.</Text>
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
            title="Your page is ready!"
            onDismiss={() => {
              params.delete("created");
              setParams(params, { replace: true });
            }}
          >
            <p>
              Change the text in each block below — the preview on the right updates as you type. When you're happy,
              press <strong>Save</strong>. This page uses the menu link <strong>{draft.slot ? slotName(draft.slot) : "none"}</strong> — see
              Account pages › “How to add to menu” to show it to customers.
            </p>
          </Banner>
        ) : null}
        {fetcher.data?.error && !saving ? (
          <Banner tone="critical">
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}
        {overLimit ? (
          <Banner tone="warning" title="Customers can't see this page" action={{ content: "See plans", url: "/app/plans" }}>
            <p>
              Your {PLANS[plan].name} plan includes {PLANS[plan].maxPages} pages and this one is over the limit. You can still edit
              it — it shows up again when you upgrade or delete another page.
            </p>
          </Banner>
        ) : null}

        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Page details
                  </Text>
                  <TextField
                    label="Page name"
                    helpText="Customers see this as the page title and in the menu."
                    value={draft.title}
                    onChange={(title) => setDraft((d) => ({ ...d, title }))}
                    autoComplete="off"
                    maxLength={60}
                  />
                  <Select
                    label="Menu link"
                    options={menuLinkOptions}
                    value={String(draft.slot)}
                    onChange={(v) => setDraft((d) => ({ ...d, slot: Number(v) }))}
                    helpText={
                      draft.slot
                        ? `In your customer account menu, add a menu item that links to “${slotName(draft.slot)}” and name it “${draft.title || "this page"}”.`
                        : "Customers can't open a page without a menu link. Pick a link to show it."
                    }
                  />
                  <Checkbox
                    label="Live — customers can see this page"
                    helpText="Changes apply when you press Save."
                    checked={draft.published}
                    onChange={(published) => setDraft((d) => ({ ...d, published }))}
                  />
                </BlockStack>
              </Card>

              <Card padding="0">
                <Box padding="400">
                  <InlineStack align="space-between" blockAlign="center">
                    <BlockStack gap="050">
                      <Text as="h2" variant="headingMd">
                        Blocks
                      </Text>
                      <Text as="p" tone="subdued" variant="bodySm">
                        Blocks are the pieces of your page. Click one to edit it.
                      </Text>
                    </BlockStack>
                    <Button icon={PlusIcon} variant="primary" onClick={() => setPicker({ open: true, at: draft.blocks.length })}>
                      Add block
                    </Button>
                  </InlineStack>
                </Box>
                <Divider />
                {draft.blocks.length === 0 ? (
                  <Box padding="600">
                    <BlockStack gap="200" inlineAlign="center">
                      <Text as="p" tone="subdued">
                        This page has no blocks yet.
                      </Text>
                      <Button onClick={() => setPicker({ open: true, at: 0 })}>Add your first block</Button>
                    </BlockStack>
                  </Box>
                ) : null}
                {draft.blocks.map((b, i) => {
                  const def = BLOCK_MAP[b.type];
                  const open = selected === b.id;
                  const locked = def && !hasPlan(plan, def.minPlan);
                  return (
                    <Box key={b.id} borderBlockStartWidth={i ? "025" : "0"} borderColor="border">
                      <div
                        style={{ background: open ? "var(--p-color-bg-surface-selected)" : undefined, transition: "background .15s" }}
                      >
                        <Box padding="300" paddingInlineStart="400">
                          <InlineStack align="space-between" blockAlign="center" wrap={false} gap="200">
                            <button
                              type="button"
                              onClick={() => setSelected(open ? null : b.id)}
                              aria-expanded={open}
                              style={{ all: "unset", cursor: "pointer", flex: 1, minWidth: 0 }}
                            >
                              <InlineStack gap="300" blockAlign="center" wrap={false}>
                                <Icon source={iconFor(def?.icon ?? "page")} tone="subdued" />
                                <BlockStack gap="0">
                                  <InlineStack gap="200" blockAlign="center">
                                    <Text as="span" variant="headingSm">
                                      {def?.name ?? b.type}
                                    </Text>
                                    {locked ? <Badge tone="warning">{`Needs ${PLANS[def.minPlan].name}`}</Badge> : null}
                                  </InlineStack>
                                  <Text as="span" variant="bodySm" tone="subdued" truncate>
                                    {summary(b) || def?.description}
                                  </Text>
                                </BlockStack>
                              </InlineStack>
                            </button>
                            <InlineStack gap="100" wrap={false}>
                              <ButtonGroup variant="segmented">
                                <Tooltip content="Move up">
                                  <Button size="slim" icon={ArrowUpIcon} disabled={i === 0} accessibilityLabel="Move up" onClick={() => move(i, -1)} />
                                </Tooltip>
                                <Tooltip content="Move down">
                                  <Button
                                    size="slim"
                                    icon={ArrowDownIcon}
                                    disabled={i === draft.blocks.length - 1}
                                    accessibilityLabel="Move down"
                                    onClick={() => move(i, 1)}
                                  />
                                </Tooltip>
                              </ButtonGroup>
                              <Tooltip content="Duplicate">
                                <Button size="slim" variant="tertiary" icon={DuplicateIcon} accessibilityLabel="Duplicate" onClick={() => duplicate(i)} />
                              </Tooltip>
                              <Tooltip content="Remove">
                                <Button size="slim" variant="tertiary" tone="critical" icon={DeleteIcon} accessibilityLabel="Remove" onClick={() => remove(b.id)} />
                              </Tooltip>
                              <Button
                                size="slim"
                                variant="tertiary"
                                icon={open ? ChevronUpIcon : ChevronDownIcon}
                                accessibilityLabel={open ? "Close" : "Edit"}
                                onClick={() => setSelected(open ? null : b.id)}
                              />
                            </InlineStack>
                          </InlineStack>
                        </Box>
                        {open ? (
                          <Box padding="400" paddingBlockStart="100">
                            <BlockStack gap="300">
                              {locked ? (
                                <Banner tone="warning">
                                  <p>
                                    Customers won't see this block on your current plan.{" "}
                                    <Button variant="plain" url="/app/plans">
                                      Upgrade
                                    </Button>
                                  </p>
                                </Banner>
                              ) : null}
                              {b.type === "deals" ? (
                                <Banner tone="info">
                                  <p>
                                    This block shows the deals you add in{" "}
                                    <Button variant="plain" url="/app/deals">
                                      Special deals
                                    </Button>
                                    .
                                  </p>
                                </Banner>
                              ) : null}
                              {b.type === "order_changes" ? (
                                <Banner tone="info">
                                  <p>
                                    Set how many minutes customers have to make changes in{" "}
                                    <Button variant="plain" url="/app/settings">
                                      Settings
                                    </Button>
                                    .
                                  </p>
                                </Banner>
                              ) : null}
                              <BlockFields block={b} onChange={(s) => updateBlock(b.id, s)} />
                            </BlockStack>
                          </Box>
                        ) : null}
                      </div>
                    </Box>
                  );
                })}
                {draft.blocks.length > 0 ? (
                  <>
                    <Divider />
                    <Box padding="300">
                      <Button fullWidth variant="tertiary" icon={PlusIcon} onClick={() => setPicker({ open: true, at: draft.blocks.length })}>
                        Add another block
                      </Button>
                    </Box>
                  </>
                ) : null}
              </Card>
            </BlockStack>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <div style={{ position: "sticky", top: 16 }}>
              <BlockStack gap="200">
                <InlineStack align="space-between">
                  <Text as="h2" variant="headingSm">
                    Preview
                  </Text>
                  <Text as="span" variant="bodySm" tone="subdued">
                    Uses your store's look when live
                  </Text>
                </InlineStack>
                <PagePreview
                  title={draft.title}
                  blocks={draft.blocks}
                  selectedId={selected}
                  onSelect={setSelected}
                  otherPages={otherPages}
                />
              </BlockStack>
            </div>
          </Layout.Section>
        </Layout>
      </BlockStack>

      <Modal open={picker.open} onClose={() => setPicker({ open: false, at: 0 })} title="Add a block" size="large">
        {CATEGORIES.map((cat) => (
          <Modal.Section key={cat}>
            <BlockStack gap="300">
              <Text as="h3" variant="headingSm">
                {cat}
              </Text>
              <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="300">
                {BLOCKS.filter((b) => b.category === cat).map((b) => {
                  const locked = !hasPlan(plan, b.minPlan);
                  return (
                    <button
                      key={b.type}
                      type="button"
                      onClick={() => (locked ? navigate("/app/plans") : add(b.type))}
                      style={{ all: "unset", cursor: "pointer", display: "block" }}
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
