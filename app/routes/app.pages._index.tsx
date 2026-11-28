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
import { makeT } from "../i18n/core";
import { adminLang } from "../i18n/server";
import { useT } from "../i18n/react";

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
  const shopRow = await getShop(shop);
  const t = makeT(adminLang(request, shopRow));
  const page = await prisma.page.findFirst({ where: { id, shop } });
  if (!page) return json({ error: t("pages.toast.notFound") }, { status: 404 });

  if (intent === "delete") {
    await prisma.page.delete({ where: { id } });
    const menu = await syncCustomerMenus(admin, shop);
    return json({
      ok: true,
      message: t(menu.ok && menu.menus ? "pages.toast.deletedFromMenu" : "pages.toast.deleted", { title: page.title }),
    });
  } else if (intent === "toggle-published") {
    await prisma.page.update({
      where: { id },
      data: { published: !page.published },
    });
    const menu = await syncCustomerMenus(admin, shop);
    const inMenu = menu.ok && menu.menus;
    const key = page.published
      ? inMenu
        ? "pages.toast.hiddenFromMenu"
        : "pages.toast.hidden"
      : inMenu
        ? "pages.toast.liveInMenu"
        : "pages.toast.live";
    return json({ ok: true, message: t(key, { title: page.title }) });
  } else if (intent === "duplicate") {
    const count = await prisma.page.count({ where: { shop } });
    const plan = PLANS[shopRow.plan as PlanId];
    if (count >= plan.maxPages) {
      return json(
        {
          error: t("pages.limit.pages", { plan: plan.name, max: plan.maxPages }),
        },
        { status: 400 },
      );
    }
    const slot = await firstFreeSlot(shop);
    await prisma.page.create({
      data: {
        shop,
        title: t("pages.copySuffix", { title: page.title }),
        slug: await uniqueSlug(shop, `${page.slug}-copy`),
        template: page.template,
        blocks: page.blocks as any,
        published: false,
        position: slot,
      },
    });
    return json({
      ok: true,
      message: t(slot ? "pages.toast.copyCreated" : "pages.toast.copyCreatedNoSlot"),
    });
  }
  return json({ ok: true });
};

type Row = ReturnType<typeof useLoaderData<typeof loader>>["pages"][number];

export default function PagesIndex() {
  const { pages, plan } = useLoaderData<typeof loader>();
  const { t } = useT();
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
      title={t("pages.title")}
      subtitle={t("pages.subtitle", {
        used: pages.length,
        limit: Number.isFinite(limit) ? formatLimit(limit) : t("pages.unlimited"),
        plan: PLANS[plan].name,
      })}
      primaryAction={{
        content: atLimit ? t("pages.upgradeToAdd") : t("pages.addPage"),
        icon: atLimit ? undefined : PlusIcon,
        onAction: () => navigate(atLimit ? "/app/plans" : "/app/pages/new"),
      }}
    >
      <BlockStack gap="400">
        {fetcher.data?.error ? (
          <Banner tone="warning" action={{ content: t("common.seePlans"), url: "/app/plans" }}>
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}

        {visible.length === 0 ? (
          <Card>
            <EmptyState
              heading={t("pages.empty.heading")}
              action={{ content: t("pages.empty.action"), url: "/app/pages/new" }}
              image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            >
              <p>{t("pages.empty.body")}</p>
            </EmptyState>
          </Card>
        ) : (
          <Card padding="0">
            {visible.map((p, i) => {
              const tpl = TEMPLATES.find((x) => x.id === p.template); // icon only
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
                              <Badge tone="critical">{t("pages.badge.overLimit")}</Badge>
                            ) : inMenu ? (
                              <Badge tone="success">{t("pages.badge.liveInMenu")}</Badge>
                            ) : p.published ? (
                              <Badge tone="attention">{t("pages.badge.liveNotInMenu")}</Badge>
                            ) : (
                              <Badge>{t("pages.badge.hidden")}</Badge>
                            )}
                          </InlineStack>
                          <Text as="span" tone="subdued" variant="bodySm">
                            {t(p.blockCount === 1 ? "pages.blockOne" : "pages.blockOther", { count: p.blockCount })}
                            {` · ${p.slot ? slotName(p.slot) : t("pages.noMenuLink")}`}
                          </Text>
                        </BlockStack>
                      </InlineStack>
                    </button>
                    <InlineStack gap="200" blockAlign="center">
                      {p.overLimit ? (
                        <Button url="/app/plans">{t("pages.upgradeToShow")}</Button>
                      ) : (
                        <Button loading={busy(p.id, "toggle-published")} onClick={() => post("toggle-published", p.id)}>
                          {p.published ? t("pages.hide") : t("pages.makeLive")}
                        </Button>
                      )}
                      <Tooltip content={atLimit ? t("pages.limitReached") : t("pages.duplicate")}>
                        <Button
                          icon={DuplicateIcon}
                          accessibilityLabel={t("pages.duplicate")}
                          disabled={atLimit}
                          loading={busy(p.id, "duplicate")}
                          onClick={() => post("duplicate", p.id)}
                        />
                      </Tooltip>
                      <Tooltip content={t("common.delete")}>
                        <Button
                          icon={DeleteIcon}
                          tone="critical"
                          accessibilityLabel={t("common.delete")}
                          onClick={() => setToDelete(p)}
                        />
                      </Tooltip>
                      <Button variant="primary" icon={EditIcon} onClick={() => navigate(`/app/pages/${p.id}`)}>
                        {t("common.edit")}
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
        title={t("pages.deleteModal.title", { title: toDelete?.title ?? "" })}
        primaryAction={{
          content: t("pages.deleteModal.action"),
          destructive: true,
          onAction: () => {
            if (toDelete) post("delete", toDelete.id);
            setToDelete(null);
          },
        }}
        secondaryActions={[{ content: t("common.keepIt"), onAction: () => setToDelete(null) }]}
      >
        <Modal.Section>
          <Text as="p">{t("pages.deleteModal.body")}</Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
