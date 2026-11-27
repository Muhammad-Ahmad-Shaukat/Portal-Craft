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
  EmptyState,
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
import { syncCustomerMenus } from "../lib/navigation.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import {
  allowedPageIds,
  ensureSlots,
  firstFreeSlot,
  uniqueSlug,
} from "../models/pages.server";
import { slotName } from "../lib/slots";
import { TEMPLATES } from "../lib/catalog";
import { PLANS, formatLimit, type PlanId } from "../lib/plans";
import { iconFor } from "../components/icons";
import { AccountSetupCard } from "../components/AccountSetupCard";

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
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  const form = await request.formData();
  const intent = String(form.get("intent"));
  const id = String(form.get("id"));
  const page = await prisma.page.findFirst({ where: { id, shop } });
  if (!page) return json({ error: "Page not found" }, { status: 404 });

  if (intent === "delete") {
    await prisma.page.delete({ where: { id } });
    const menu = await syncCustomerMenus(admin, shop);
    return json({
      ok: true,
      message: menu.ok && menu.menus ? `“${page.title}” deleted and removed from your menu` : `“${page.title}” deleted`,
    });
  } else if (intent === "toggle-published") {
    await prisma.page.update({
      where: { id },
      data: { published: !page.published },
    });
    const menu = await syncCustomerMenus(admin, shop);
    const where = menu.ok && menu.menus ? (page.published ? " and removed from your menu" : " and added to your menu") : "";
    return json({
      ok: true,
      message: page.published ? `“${page.title}” is now hidden${where}` : `“${page.title}” is now live${where}`,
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
        ? "Copy created. It's hidden until you click “Make live”."
        : "Copy created (hidden). Open it and choose a menu link to show it.",
    });
  }
  return json({ ok: true });
};

type Row = ReturnType<typeof useLoaderData<typeof loader>>["pages"][number];

export default function PagesIndex() {
  const { pages, plan } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ error?: string; message?: string }>();
  const shopify = useAppBridge();
  const navigate = useNavigate();
  const handled = useRef<unknown>(null);
  const [toDelete, setToDelete] = useState<Row | null>(null);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (fetcher.data.message) shopify.toast.show(fetcher.data.message);
  }, [fetcher.state, fetcher.data, shopify]);

  const limit = PLANS[plan].maxPages;
  const atLimit = pages.length >= limit;
  const deleting =
    fetcher.state !== "idle" && fetcher.formData?.get("intent") === "delete" ? String(fetcher.formData.get("id")) : null;
  const busy = (id: string, intent: string) =>
    fetcher.state !== "idle" && fetcher.formData?.get("id") === id && fetcher.formData?.get("intent") === intent;
  const post = (intent: string, id: string) => fetcher.submit({ intent, id }, { method: "post" });
  const visible = pages.filter((p) => p.id !== deleting);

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
          <Banner tone="warning" action={{ content: "See plans", url: "/app/plans" }}>
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}

        {visible.length === 0 ? (
          <Card>
            <EmptyState
              heading="Create your first account page"
              action={{ content: "Choose a template", url: "/app/pages/new" }}
              image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            >
              <p>
                Pick a ready-made page like Order tracking, Invoices or Special deals. It goes live and into your customer menu as
                soon as you create it.
              </p>
            </EmptyState>
          </Card>
        ) : (
          <Card padding="0">
            {visible.map((p, i) => {
              const tpl = TEMPLATES.find((t) => t.id === p.template);
              const inMenu = p.published && !p.overLimit && p.slot >= 1;
              return (
                <Box key={p.id} padding="400" borderBlockStartWidth={i ? "025" : "0"} borderColor="border">
                  <InlineStack align="space-between" blockAlign="center" gap="400">
                    <button
                      type="button"
                      onClick={() => navigate(`/app/pages/${p.id}`)}
                      style={{
                        all: "unset",
                        cursor: "pointer",
                        flex: 1,
                        minWidth: 220,
                        display: "flex",
                        justifyContent: "flex-start",
                        textAlign: "left",
                      }}
                    >
                      <InlineStack gap="300" blockAlign="center" wrap={false}>
                        <Box background="bg-fill-info-secondary" borderRadius="200" padding="200">
                          <Icon source={iconFor(tpl?.icon ?? "page")} tone="info" />
                        </Box>
                        <BlockStack gap="100">
                          <InlineStack gap="200" blockAlign="center">
                            <Text as="span" variant="headingSm">
                              {p.title}
                            </Text>
                            {p.overLimit ? (
                              <Badge tone="critical">Over plan limit</Badge>
                            ) : inMenu ? (
                              <Badge tone="success">Live · in menu</Badge>
                            ) : p.published ? (
                              <Badge tone="attention">Live · not in menu</Badge>
                            ) : (
                              <Badge>Hidden</Badge>
                            )}
                          </InlineStack>
                          <Text as="span" tone="subdued" variant="bodySm">
                            {p.blockCount} {p.blockCount === 1 ? "block" : "blocks"}
                            {p.slot ? ` · ${slotName(p.slot)}` : " · no menu link (open the page to choose one)"}
                          </Text>
                        </BlockStack>
                      </InlineStack>
                    </button>
                    <InlineStack gap="200" blockAlign="center">
                      {p.overLimit ? (
                        <Button url="/app/plans">Upgrade to show</Button>
                      ) : (
                        <Button loading={busy(p.id, "toggle-published")} onClick={() => post("toggle-published", p.id)}>
                          {p.published ? "Hide" : "Make live"}
                        </Button>
                      )}
                      <Tooltip content={atLimit ? "Your plan's page limit is reached" : "Duplicate"}>
                        <Button
                          icon={DuplicateIcon}
                          accessibilityLabel="Duplicate"
                          disabled={atLimit}
                          loading={busy(p.id, "duplicate")}
                          onClick={() => post("duplicate", p.id)}
                        />
                      </Tooltip>
                      <Tooltip content="Delete">
                        <Button icon={DeleteIcon} tone="critical" accessibilityLabel="Delete" onClick={() => setToDelete(p)} />
                      </Tooltip>
                      <Button variant="primary" icon={EditIcon} onClick={() => navigate(`/app/pages/${p.id}`)}>
                        Edit
                      </Button>
                    </InlineStack>
                  </InlineStack>
                </Box>
              );
            })}
          </Card>
        )}

        <AccountSetupCard />
      </BlockStack>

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
        secondaryActions={[{ content: "Keep it", onAction: () => setToDelete(null) }]}
      >
        <Modal.Section>
          <Text as="p">
            The page is removed for customers and taken out of your customer account menu. This can't be undone. To remove it
            only for a while, use “Hide” instead.
          </Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
