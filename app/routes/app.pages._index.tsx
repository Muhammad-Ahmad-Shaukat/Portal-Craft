import { useEffect, useRef, useState } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Icon,
  InlineStack,
  List,
  Modal,
  Page,
  Text,
  Tooltip,
} from "@shopify/polaris";
import {
  DeleteIcon,
  DuplicateIcon,
  EditIcon,
  PlusIcon,
} from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import {
  allowedPageIds,
  ensureSlots,
  firstFreeSlot,
  uniqueSlug,
} from "../models/pages.server";
import { MENU_SLOTS, slotName } from "../lib/slots";
import { TEMPLATES } from "../lib/catalog";
import { PLANS, formatLimit, type PlanId } from "../lib/plans";
import { iconFor } from "../components/icons";
import { SetupButtons } from "../components/SetupButtons";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  await ensureSlots(session.shop);
  const [shopRow, pages] = await Promise.all([
    getShop(session.shop),
    prisma.page.findMany({
      where: { shop: session.shop },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    }),
  ]);
  const plan = shopRow.plan as PlanId;
  const allowed = allowedPageIds(pages, plan);
  return json({
    plan,
    pages: pages.map((p) => ({
      id: p.id,
      title: p.title,
      template: p.template,
      published: p.published,
      slot: p.position,
      overLimit: !allowed.has(p.id),
      blockCount: Array.isArray(p.blocks) ? (p.blocks as unknown[]).length : 0,
    })),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const form = await request.formData();
  const intent = String(form.get("intent"));
  const id = String(form.get("id"));
  const page = await prisma.page.findFirst({ where: { id, shop } });
  if (!page) return json({ error: "Page not found" }, { status: 404 });

  if (intent === "delete") {
    await prisma.page.delete({ where: { id } });
    return json({ ok: true, message: `“${page.title}” deleted` });
  } else if (intent === "toggle-published") {
    await prisma.page.update({
      where: { id },
      data: { published: !page.published },
    });
    return json({
      ok: true,
      message: page.published
        ? `“${page.title}” is now hidden`
        : `“${page.title}” is now live`,
    });
  } else if (intent === "duplicate") {
    const shopRow = await getShop(shop);
    const count = await prisma.page.count({ where: { shop } });
    const plan = PLANS[shopRow.plan as PlanId];
    if (count >= plan.maxPages) {
      return json(
        {
          error: `Your ${plan.name} plan includes ${plan.maxPages} pages. Upgrade to add more.`,
        },
        { status: 400 },
      );
    }
    const slot = await firstFreeSlot(shop);
    await prisma.page.create({
      data: {
        shop,
        title: `${page.title} (copy)`,
        slug: await uniqueSlug(shop, `${page.slug}-copy`),
        template: page.template,
        blocks: page.blocks as any,
        published: false,
        position: slot,
      },
    });
    return json({
      ok: true,
      message: slot
        ? `Copy created (hidden) using ${slotName(slot)}`
        : "Copy created (hidden) — give it a menu link to show it",
    });
  }
  return json({ ok: true });
};

type Row = ReturnType<typeof useLoaderData<typeof loader>>["pages"][number];

export default function PagesIndex() {
  const { pages, plan } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ error?: string; message?: string }>();
  const shopify = useAppBridge();
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (
      fetcher.state === "idle" &&
      fetcher.data?.message &&
      handled.current !== fetcher.data
    ) {
      handled.current = fetcher.data;
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.state, fetcher.data, shopify]);
  const navigate = useNavigate();
  const [toDelete, setToDelete] = useState<Row | null>(null);
  const [howTo, setHowTo] = useState<Row | null>(null);

  const limit = PLANS[plan].maxPages;
  const atLimit = pages.length >= limit;
  // Only show as many menu links as the plan includes (max 10)
  const slotCount = Math.min(
    MENU_SLOTS,
    Number.isFinite(limit) ? limit : MENU_SLOTS,
  );
  // Show every link the plan includes, plus any higher link still in use (e.g. after a downgrade)
  const highestUsed = Math.max(0, ...pages.map((p) => p.slot));
  const slots = Array.from(
    { length: Math.max(slotCount, highestUsed) },
    (_, i) => i + 1,
  );
  const unlinked = pages.filter((p) => !p.slot);
  const deleting =
    fetcher.state !== "idle" && fetcher.formData?.get("intent") === "delete"
      ? String(fetcher.formData.get("id"))
      : null;
  const busy = (id: string, intent: string) =>
    fetcher.state !== "idle" &&
    fetcher.formData?.get("id") === id &&
    fetcher.formData?.get("intent") === intent;

  const post = (intent: string, id: string) =>
    fetcher.submit({ intent, id }, { method: "post" });

  const pageRow = (p: Row) => {
    const tpl = TEMPLATES.find((t) => t.id === p.template);
    return (
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="center" gap="400">
          <InlineStack gap="300" blockAlign="center" wrap={false}>
            <Box
              background="bg-fill-info-secondary"
              borderRadius="200"
              padding="200"
            >
              <Icon source={iconFor(tpl?.icon ?? "page")} tone="info" />
            </Box>
            <BlockStack gap="100">
              <InlineStack gap="200" blockAlign="center">
                <Text as="span" variant="headingSm">
                  {p.title}
                </Text>
                {p.overLimit ? (
                  <Badge tone="critical">Over plan limit</Badge>
                ) : p.published ? (
                  <Badge tone="success">Live</Badge>
                ) : (
                  <Badge>Hidden</Badge>
                )}
              </InlineStack>
              <Text as="span" tone="subdued" variant="bodySm">
                {p.blockCount} {p.blockCount === 1 ? "block" : "blocks"}
              </Text>
            </BlockStack>
          </InlineStack>
          <InlineStack gap="200" blockAlign="center">
            {p.overLimit ? (
              <Button url="/app/plans">Upgrade to show</Button>
            ) : (
              <Button
                loading={busy(p.id, "toggle-published")}
                onClick={() => post("toggle-published", p.id)}
              >
                {p.published ? "Hide" : "Make live"}
              </Button>
            )}
            <Tooltip
              content={
                atLimit ? "Your plan's page limit is reached" : "Duplicate"
              }
            >
              <Button
                icon={DuplicateIcon}
                accessibilityLabel="Duplicate"
                disabled={atLimit}
                loading={busy(p.id, "duplicate")}
                onClick={() => post("duplicate", p.id)}
              />
            </Tooltip>
            <Tooltip content="Delete">
              <Button
                icon={DeleteIcon}
                tone="critical"
                accessibilityLabel="Delete"
                onClick={() => setToDelete(p)}
              />
            </Tooltip>
            <Button
              variant="primary"
              icon={EditIcon}
              onClick={() => navigate(`/app/pages/${p.id}`)}
            >
              Edit
            </Button>
          </InlineStack>
        </InlineStack>
        {p.slot && !p.overLimit ? (
          <InlineStack gap="300" blockAlign="center">
            <SetupButtons pageId={p.id} />
            <Button variant="plain" onClick={() => setHowTo(p)}>
              How does this work?
            </Button>
          </InlineStack>
        ) : null}
      </BlockStack>
    );
  };

  return (
    <Page
      title="Account pages"
      subtitle={`${pages.length} of ${formatLimit(limit)} pages used on the ${PLANS[plan].name} plan`}
      primaryAction={{
        content: atLimit ? "Upgrade to add more pages" : "Add page",
        icon: atLimit ? undefined : PlusIcon,
        onAction: () => navigate(atLimit ? "/app/plans" : "/app/pages/new"),
      }}
    >
      <BlockStack gap="400">
        {fetcher.data?.error ? (
          <Banner
            tone="warning"
            action={{ content: "See plans", url: "/app/plans" }}
          >
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}

        <Card>
          <BlockStack gap="300">
            <Text as="h2" variant="headingMd">
              How it works
            </Text>
            <List type="number">
              <List.Item>
                Create a page here — pick a ready-made template or start blank.
              </List.Item>
              <List.Item>
                Click <strong>Add to account pages</strong> on the page. The
                editor opens on AccountCraft — click <strong>Add</strong>, then{" "}
                <strong>Save</strong> (only needed once).
              </List.Item>
              <List.Item>
                Click <strong>Add to menu</strong>. The page is added to your
                customer account menu with its name — done!
              </List.Item>
            </List>
            <Text as="p" tone="subdued" variant="bodySm">
              Prefer doing it by hand? These are the manual steps:
            </Text>
            <List type="number">
              <List.Item>
                Each page gets a <strong>menu link</strong> (shown below, like
                “AccountCraft page 1”). Add that link in{" "}
                <strong>Settings › Checkout › Customize › Apps</strong>.
              </List.Item>
              <List.Item>
                In <strong>Content › Menus › Customer account menu</strong>, add
                a menu item, choose the same link and give it your page's name
                (for example “Invoices”).
              </List.Item>
            </List>
            <InlineStack gap="200">
              <Button url="shopify:admin/settings/checkout" target="_top">
                Open checkout & accounts editor
              </Button>
              <Button url="shopify:admin/content/menus" target="_top">
                Open menus
              </Button>
            </InlineStack>
          </BlockStack>
        </Card>

        <Card padding="0">
          <Box padding="400">
            <BlockStack gap="100">
              <Text as="h2" variant="headingMd">
                Your menu links
              </Text>
              <Text as="p" tone="subdued">
                Your {PLANS[plan].name} plan includes {slotCount} menu{" "}
                {slotCount === 1 ? "link" : "links"}. Empty links show customers
                a “not set up yet” message, so only add the ones you use to your
                menu.
              </Text>
            </BlockStack>
          </Box>
          {slots.map((n) => {
            const p = pages.find((x) => x.slot === n && x.id !== deleting);
            return (
              <Box
                key={n}
                padding="400"
                borderBlockStartWidth="025"
                borderColor="border"
              >
                <BlockStack gap="200">
                  <InlineStack gap="200" blockAlign="center">
                    <Badge tone={p ? "info" : undefined}>{slotName(n)}</Badge>
                    {n > slotCount ? (
                      <Badge tone="attention">Beyond your plan</Badge>
                    ) : null}
                    {!p ? (
                      <Text as="span" tone="subdued">
                        Not set up
                      </Text>
                    ) : null}
                  </InlineStack>
                  {p ? (
                    pageRow(p)
                  ) : (
                    <InlineStack align="space-between" blockAlign="center">
                      <Text as="p" tone="subdued">
                        No page uses this link yet. If it's already in your
                        customer account menu, customers will see “This page
                        hasn't been set up yet”.
                      </Text>
                      {atLimit ? (
                        <Button url="/app/plans">Upgrade to add a page</Button>
                      ) : (
                        <Button
                          icon={PlusIcon}
                          onClick={() => navigate(`/app/pages/new?slot=${n}`)}
                        >
                          Add a page
                        </Button>
                      )}
                    </InlineStack>
                  )}
                </BlockStack>
              </Box>
            );
          })}
        </Card>

        {unlinked.length ? (
          <Card padding="0">
            <Box padding="400">
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">
                  Pages without a menu link
                </Text>
                <Text as="p" tone="subdued">
                  Customers can't open these pages yet. Click Edit and choose a
                  menu link to show one.
                </Text>
              </BlockStack>
            </Box>
            {unlinked.map((p) => (
              <Box
                key={p.id}
                padding="400"
                borderBlockStartWidth="025"
                borderColor="border"
              >
                {pageRow(p)}
              </Box>
            ))}
          </Card>
        ) : null}
      </BlockStack>

      <Modal
        open={Boolean(howTo)}
        onClose={() => setHowTo(null)}
        title={`Add “${howTo?.title}” to your customer account menu`}
        primaryAction={{ content: "Done", onAction: () => setHowTo(null) }}
      >
        {howTo ? (
          <Modal.Section>
            <BlockStack gap="400">
              <BlockStack gap="200">
                <Text as="h3" variant="headingSm">
                  Step 1 — Turn on the link (once)
                </Text>
                <List type="number">
                  <List.Item>
                    Open <strong>Settings › Checkout › Customize</strong>.
                  </List.Item>
                  <List.Item>
                    At the top, switch the page to a customer account page (for
                    example Profile).
                  </List.Item>
                  <List.Item>
                    Open <strong>Apps</strong> and add{" "}
                    <strong>{slotName(howTo.slot)}</strong>. Click Save.
                  </List.Item>
                </List>
                <InlineStack>
                  <Button url="shopify:admin/settings/checkout" target="_top">
                    Open checkout & accounts editor
                  </Button>
                </InlineStack>
              </BlockStack>
              <BlockStack gap="200">
                <Text as="h3" variant="headingSm">
                  Step 2 — Add it to the menu
                </Text>
                <List type="number">
                  <List.Item>
                    Open{" "}
                    <strong>Content › Menus › Customer account menu</strong>.
                  </List.Item>
                  <List.Item>
                    Click <strong>Add menu item</strong>, and in the link field
                    choose <strong>{slotName(howTo.slot)}</strong>.
                  </List.Item>
                  <List.Item>
                    Name the menu item <strong>{howTo.title}</strong> and click
                    Save.
                  </List.Item>
                </List>
                <InlineStack>
                  <Button url="shopify:admin/content/menus" target="_top">
                    Open menus
                  </Button>
                </InlineStack>
              </BlockStack>
            </BlockStack>
          </Modal.Section>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title={`Delete “${toDelete?.title}”?`}
        primaryAction={{
          content: "Delete page",
          destructive: true,
          onAction: () => {
            if (toDelete) post("delete", toDelete.id);
            setToDelete(null);
          },
        }}
        secondaryActions={[
          { content: "Keep it", onAction: () => setToDelete(null) },
        ]}
      >
        <Modal.Section>
          <Text as="p">
            Customers won't be able to see this page anymore
            {toDelete?.slot
              ? `, and ${slotName(toDelete.slot)} will show “not set up yet” until you add another page`
              : ""}
            . This can't be undone.
          </Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
