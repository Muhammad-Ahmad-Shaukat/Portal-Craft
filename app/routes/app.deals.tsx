import { useEffect, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  EmptyState,
  InlineGrid,
  InlineStack,
  Modal,
  Page,
  Select,
  Text,
  TextField,
  Thumbnail,
} from "@shopify/polaris";
import { DiscountIcon, LockIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { hasPlan, PLANS, type PlanId } from "../lib/plans";
import { makeT } from "../i18n/core";
import { adminLang } from "../i18n/server";
import { useT } from "../i18n/react";

type DiscountOption = { id: string; title: string; code: string; status: string };

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [shopRow, deals] = await Promise.all([
    getShop(session.shop),
    prisma.deal.findMany({ where: { shop: session.shop }, orderBy: [{ position: "asc" }, { createdAt: "desc" }] }),
  ]);

  let discounts: DiscountOption[] = [];
  try {
    const res = await admin.graphql(
      `#graphql
      query DealDiscounts {
        codeDiscountNodes(first: 100, sortKey: CREATED_AT, reverse: true) {
          nodes {
            id
            codeDiscount {
              __typename
              ... on DiscountCodeBasic { title status codes(first: 1) { nodes { code } } }
              ... on DiscountCodeBxgy { title status codes(first: 1) { nodes { code } } }
              ... on DiscountCodeFreeShipping { title status codes(first: 1) { nodes { code } } }
              ... on DiscountCodeApp { title status codes(first: 1) { nodes { code } } }
            }
          }
        }
      }`,
    );
    const body: any = await res.json();
    discounts = (body?.data?.codeDiscountNodes?.nodes ?? [])
      .map((n: any) => ({
        id: n.id,
        title: n.codeDiscount?.title ?? "",
        code: n.codeDiscount?.codes?.nodes?.[0]?.code ?? "",
        status: n.codeDiscount?.status ?? "",
      }))
      .filter((d: DiscountOption) => d.code);
  } catch (e) {
    console.error("Could not load discounts", e);
  }

  return json({
    plan: shopRow.plan as PlanId,
    discounts,
    deals: deals.map((d) => ({
      ...d,
      startsAt: d.startsAt?.toISOString().slice(0, 10) ?? "",
      endsAt: d.endsAt?.toISOString().slice(0, 10) ?? "",
    })),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const shopRow = await getShop(shop);
  const isPro = hasPlan(shopRow.plan as PlanId, "pro");
  const t = makeT(adminLang(request, shopRow));
  const body = await request.json();

  if (body.intent === "delete") {
    await prisma.deal.deleteMany({ where: { id: body.id, shop } });
    return json({ ok: true, message: t("deals.messages.deleted") });
  }
  if (body.intent === "toggle") {
    const d = await prisma.deal.findFirst({ where: { id: body.id, shop } });
    if (d) await prisma.deal.update({ where: { id: d.id }, data: { active: !d.active } });
    return json({ ok: true, message: d?.active ? t("deals.messages.paused") : t("deals.messages.showingAgain") });
  }

  const title = String(body.title || "").trim().slice(0, 80);
  const code = String(body.code || "").trim().slice(0, 60);
  if (!title || !code) return json({ error: t("deals.messages.missingFields") }, { status: 400 });

  const data = {
    title,
    code,
    discountId: body.discountId || null,
    description: String(body.description || "").slice(0, 400),
    imageUrl: String(body.imageUrl || "").trim() || null,
    buttonLabel: String(body.buttonLabel || t("deals.form.defaultButton")).slice(0, 30),
    buttonUrl: String(body.buttonUrl || "").trim() || null,
    active: body.active !== false,
    customerTags: isPro
      ? String(body.customerTags || "")
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean)
          .slice(0, 20)
      : [],
    startsAt: isPro && body.startsAt ? new Date(body.startsAt) : null,
    endsAt: isPro && body.endsAt ? new Date(`${body.endsAt}T23:59:59`) : null,
  };

  if (body.id) {
    await prisma.deal.updateMany({ where: { id: body.id, shop }, data });
  } else {
    const count = await prisma.deal.count({ where: { shop } });
    await prisma.deal.create({ data: { ...data, shop, position: count } });
  }
  return json({ ok: true, message: t("deals.messages.saved"), saved: true });
};

/** Blank form. buttonLabel is filled with the translated "Shop now" when the form opens. */
const EMPTY = {
  id: "",
  title: "",
  description: "",
  code: "",
  discountId: "",
  imageUrl: "",
  buttonLabel: "",
  buttonUrl: "",
  customerTags: "",
  startsAt: "",
  endsAt: "",
  active: true,
};

export default function Deals() {
  const { deals, discounts, plan } = useLoaderData<typeof loader>();
  const { t } = useT();
  // One fetcher for the add/edit form, one for the Pause/Delete buttons on each card
  const fetcher = useFetcher<{ ok?: boolean; error?: string; message?: string; saved?: boolean }>({ key: "deal-form" });
  const rowFetcher = useFetcher<{ ok?: boolean; message?: string }>({ key: "deal-row" });
  const shopify = useAppBridge();
  const [form, setFormState] = useState<typeof EMPTY | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [toDelete, setToDelete] = useState<{ id: string; title: string } | null>(null);
  const handled = useRef<unknown>(null);
  const setForm: typeof setFormState = (v) => {
    setFormError(null); // never show an old error in a freshly opened form
    setFormState(v);
  };
  const isAdvanced = hasPlan(plan, "advanced");
  const isPro = hasPlan(plan, "pro");
  const blank = () => ({ ...EMPTY, buttonLabel: t("deals.form.defaultButton") });

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (fetcher.data.ok) {
      setFormState(null);
      if (fetcher.data.message) shopify.toast.show(fetcher.data.message);
    } else if (fetcher.data.error) {
      setFormError(fetcher.data.error);
    }
  }, [fetcher.state, fetcher.data, shopify]);

  useEffect(() => {
    if (rowFetcher.state === "idle" && rowFetcher.data?.message && handled.current !== rowFetcher.data) {
      handled.current = rowFetcher.data;
      shopify.toast.show(rowFetcher.data.message);
    }
  }, [rowFetcher.state, rowFetcher.data, shopify]);

  const submit = (data: Record<string, unknown>) =>
    fetcher.submit(JSON.stringify(data) as any, { method: "post", encType: "application/json" });
  const rowAction = (intent: string, id: string) =>
    rowFetcher.submit(JSON.stringify({ intent, id }) as any, { method: "post", encType: "application/json" });
  const rowBusy = (intent: string, id: string) => {
    if (rowFetcher.state === "idle" || !rowFetcher.json) return false;
    const j = rowFetcher.json as { intent?: string; id?: string };
    return j.intent === intent && j.id === id;
  };

  const set = (k: keyof typeof EMPTY) => (v: any) => setForm((f) => (f ? { ...f, [k]: v } : f));

  if (!isAdvanced) {
    return (
      <Page title={t("deals.title")}>
        <Card>
          <EmptyState
            heading={t("deals.locked.heading")}
            action={{ content: t("deals.locked.action"), url: "/app/plans" }}
            image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
          >
            <p>{t("deals.locked.body")}</p>
          </EmptyState>
        </Card>
      </Page>
    );
  }

  const discountOptions = [
    { label: discounts.length ? t("deals.form.chooseDiscount") : t("deals.form.noDiscounts"), value: "" },
    ...discounts.map((d) => {
      const statusKey = d.status.toLowerCase();
      const statusText = ["active", "expired", "scheduled"].includes(statusKey) ? t(`deals.discountStatus.${statusKey}`) : statusKey;
      return {
        label: `${d.code} — ${d.title}${d.status !== "ACTIVE" ? ` (${statusText})` : ""}`,
        value: d.id,
      };
    }),
  ];

  return (
    <Page
      title={t("deals.title")}
      subtitle={t("deals.subtitle")}
      primaryAction={{ content: t("deals.addDeal"), onAction: () => {
          setManual(false);
          setForm(blank());
        },
      }}
    >
      <BlockStack gap="400">
        <Banner tone="info">
          <p>
            {t("deals.banner.beforeBlock")} <strong>{t("deals.banner.block")}</strong> {t("deals.banner.afterBlock")}{" "}
            <strong>{t("deals.banner.discounts")}</strong> {t("deals.banner.afterDiscounts")}
          </p>
        </Banner>

        {deals.length === 0 ? (
          <Card>
            <EmptyState
              heading={t("deals.empty.heading")}
              action={{ content: t("deals.empty.action"), onAction: () => setForm(blank()) }}
              secondaryAction={{ content: t("deals.empty.secondaryAction"), url: "shopify:admin/discounts/new", target: "_top" } as any}
              image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            >
              <p>{t("deals.empty.body")}</p>
            </EmptyState>
          </Card>
        ) : (
          <InlineGrid columns={{ xs: 1, md: 2 }} gap="400">
            {deals.map((d) => (
              <Card key={d.id}>
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="start" wrap={false} gap="300">
                    <InlineStack gap="300" blockAlign="center" wrap={false}>
                      <Thumbnail source={d.imageUrl || DiscountIcon} alt="" size="small" />
                      <BlockStack gap="050">
                        <Text as="h3" variant="headingSm">
                          {d.title}
                        </Text>
                        <Text as="span" tone="subdued" variant="bodySm">
                          {t("deals.card.code")} <strong>{d.code}</strong>
                        </Text>
                      </BlockStack>
                    </InlineStack>
                    {d.active ? <Badge tone="success">{t("deals.card.showing")}</Badge> : <Badge>{t("deals.card.paused")}</Badge>}
                  </InlineStack>
                  {d.description ? <Text as="p">{d.description}</Text> : null}
                  <InlineStack gap="200">
                    {d.customerTags.length ? (
                      <Badge tone="info">{t("deals.card.onlyFor", { tags: d.customerTags.join(", ") })}</Badge>
                    ) : (
                      <Badge>{t("deals.card.everyone")}</Badge>
                    )}
                    {d.endsAt ? <Badge tone="attention">{t("deals.card.ends", { date: d.endsAt })}</Badge> : null}
                  </InlineStack>
                  <InlineStack gap="200">
                    <Button
                      onClick={() => {
                        setManual(!discounts.some((x) => x.id === d.discountId));
                        setForm({
                          ...EMPTY,
                          ...d,
                          discountId: d.discountId ?? "",
                          imageUrl: d.imageUrl ?? "",
                          buttonUrl: d.buttonUrl ?? "",
                          customerTags: d.customerTags.join(", "),
                        });
                      }}
                    >
                      {t("common.edit")}
                    </Button>
                    <Button loading={rowBusy("toggle", d.id)} onClick={() => rowAction("toggle", d.id)}>
                      {d.active ? t("deals.card.pause") : t("deals.card.showAgain")}
                    </Button>
                    <Button tone="critical" variant="plain" onClick={() => setToDelete({ id: d.id, title: d.title })}>
                      {t("common.delete")}
                    </Button>
                  </InlineStack>
                </BlockStack>
              </Card>
            ))}
          </InlineGrid>
        )}
      </BlockStack>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? t("deals.form.editTitle") : t("deals.form.addTitle")}
        primaryAction={{ content: t("deals.form.save"), loading: fetcher.state !== "idle", onAction: () => form && submit(form) }}
        secondaryActions={[{ content: t("common.cancel"), onAction: () => setForm(null) }]}
      >
        {form ? (
          <>
            <Modal.Section>
              <BlockStack gap="300">
                {formError ? (
                  <Banner tone="critical">
                    <p>{formError}</p>
                  </Banner>
                ) : null}
                {!manual ? (
                  <Select
                    label={t("deals.form.discountCode")}
                    options={discountOptions}
                    value={form.discountId}
                    onChange={(id) => {
                      const d = discounts.find((x) => x.id === id);
                      setForm((f) => (f ? { ...f, discountId: id, code: d?.code ?? "", title: f.title || d?.title || "" } : f));
                    }}
                    helpText={
                      <Button variant="plain" onClick={() => setManual(true)}>
                        {t("deals.form.typeCode")}
                      </Button>
                    }
                  />
                ) : (
                  <TextField
                    label={t("deals.form.discountCode")}
                    value={form.code}
                    onChange={(v) => setForm((f) => (f ? { ...f, code: v.toUpperCase(), discountId: "" } : f))}
                    autoComplete="off"
                    helpText={
                      discounts.length ? (
                        <Button variant="plain" onClick={() => setManual(false)}>
                          {t("deals.form.pickFromDiscounts")}
                        </Button>
                      ) : (
                        t("deals.form.codeMustExist")
                      )
                    }
                  />
                )}
                <TextField
                  label={t("deals.form.titleLabel")}
                  value={form.title}
                  onChange={set("title")}
                  autoComplete="off"
                  placeholder={t("deals.form.titlePlaceholder")}
                />
                <TextField label={t("deals.form.description")} value={form.description} onChange={set("description")} multiline={2} autoComplete="off" />
                <TextField
                  label={t("deals.form.imageUrl")}
                  value={form.imageUrl}
                  onChange={set("imageUrl")}
                  autoComplete="off"
                  placeholder="https://cdn.shopify.com/..."
                />
                <InlineGrid columns={2} gap="300">
                  <TextField label={t("deals.form.buttonText")} value={form.buttonLabel} onChange={set("buttonLabel")} autoComplete="off" />
                  <TextField
                    label={t("deals.form.buttonUrl")}
                    value={form.buttonUrl}
                    onChange={set("buttonUrl")}
                    autoComplete="off"
                    helpText={t("deals.form.buttonUrlHelp")}
                  />
                </InlineGrid>
                <Checkbox label={t("deals.form.show")} checked={form.active} onChange={set("active")} />
              </BlockStack>
            </Modal.Section>
            <Modal.Section>
              <BlockStack gap="300">
                <InlineStack gap="200" blockAlign="center">
                  <Text as="h3" variant="headingSm">
                    {t("deals.form.whoAndWhen")}
                  </Text>
                  {!isPro ? (
                    <Badge tone="info" icon={LockIcon}>
                      {t("deals.form.planBadge", { plan: PLANS.pro.name })}
                    </Badge>
                  ) : null}
                </InlineStack>
                <TextField
                  label={t("deals.form.tagsLabel")}
                  value={form.customerTags}
                  onChange={set("customerTags")}
                  disabled={!isPro}
                  placeholder={t("deals.form.tagsPlaceholder")}
                  helpText={t("deals.form.tagsHelp")}
                  autoComplete="off"
                />
                <InlineGrid columns={2} gap="300">
                  <TextField
                    label={t("deals.form.startDate")}
                    type="date"
                    value={form.startsAt}
                    onChange={set("startsAt")}
                    disabled={!isPro}
                    autoComplete="off"
                  />
                  <TextField
                    label={t("deals.form.endDate")}
                    type="date"
                    value={form.endsAt}
                    onChange={set("endsAt")}
                    disabled={!isPro}
                    autoComplete="off"
                  />
                </InlineGrid>
                {!isPro ? (
                  <Box>
                    <Button variant="plain" url="/app/plans">
                      {t("deals.form.upgradePro")}
                    </Button>
                  </Box>
                ) : null}
              </BlockStack>
            </Modal.Section>
          </>
        ) : null}
      </Modal>
      <Modal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title={t("deals.deleteModal.title", { title: toDelete?.title ?? "" })}
        primaryAction={{
          content: t("deals.deleteModal.action"),
          destructive: true,
          onAction: () => {
            if (toDelete) rowAction("delete", toDelete.id);
            setToDelete(null);
          },
        }}
        secondaryActions={[{ content: t("common.keepIt"), onAction: () => setToDelete(null) }]}
      >
        <Modal.Section>
          <Text as="p">{t("deals.deleteModal.body")}</Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
