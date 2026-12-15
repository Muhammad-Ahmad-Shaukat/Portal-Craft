import { useEffect, useRef, useState } from "react";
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
  Checkbox,
  InlineStack,
  Layout,
  List,
  Modal,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { hasPlan, type PlanId } from "../lib/plans";
import {
  DELETION_LIMITS,
  cleanDeletionSettings,
  type DeletionSettings,
} from "../lib/account-deletion";
import {
  approveRequest,
  cancelRequest,
  declineRequest,
  getDeletionSettings,
  saveDeletionSettings,
} from "../lib/account-deletion.server";
import { editorLink } from "../lib/navigation.server";
import { useT } from "../i18n/react";

const SCOPE = "write_customer_data_erasure";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const [s, settings, waiting, recent] = await Promise.all([
    getShop(session.shop),
    getDeletionSettings(session.shop),
    prisma.accountDeletion.findMany({
      where: { shop: session.shop, status: { in: ["pending", "failed"] } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.accountDeletion.findMany({
      where: {
        shop: session.shop,
        status: { in: ["erasing", "declined", "cancelled"] },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
  ]);
  return json({
    plan: s.plan as PlanId,
    settings,
    waiting,
    recent,
    // Shopify asks the merchant to approve this permission after the app update
    canErase: (session.scope ?? "").split(",").includes(SCOPE),
  });
};

type ActionData =
  | { ok: true; intent: string; settings?: DeletionSettings; url?: string }
  | { ok: false; intent: string; error: string };

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const b = await request.json().catch(() => ({}));
  const intent = String(b?.intent ?? "");
  const shop = session.shop;
  const plan = (await getShop(shop)).plan as PlanId;
  const fail = (error: string) =>
    json<ActionData>({ ok: false, intent, error });

  switch (intent) {
    case "editor":
      return json<ActionData>({
        ok: true,
        intent,
        url: await editorLink(admin, "account-delete"),
      });
    case "save":
      if (!hasPlan(plan, "advanced")) return fail("locked");
      return json<ActionData>({
        ok: true,
        intent,
        settings: await saveDeletionSettings(shop, b.settings),
      });
    case "approve": {
      if (!hasPlan(plan, "advanced")) return fail("locked");
      const problem = await approveRequest(admin, shop, String(b.id));
      return problem ? fail(problem) : json<ActionData>({ ok: true, intent });
    }
    case "decline":
      return (await declineRequest(shop, String(b.id)))
        ? json<ActionData>({ ok: true, intent })
        : fail("not_found");
    case "cancel": {
      const problem = await cancelRequest(admin, shop, String(b.id));
      return problem ? fail(problem) : json<ActionData>({ ok: true, intent });
    }
    default:
      return fail("unknown");
  }
};

type Row = ReturnType<typeof useLoaderData<typeof loader>>["waiting"][number];

const STATUS_TONE: Record<
  string,
  "attention" | "critical" | "info" | "success" | undefined
> = {
  pending: "attention",
  failed: "critical",
  erasing: "info",
  declined: undefined,
  cancelled: undefined,
};

const customerAdminUrl = (gid: string) =>
  `shopify:admin/customers/${gid.split("/").pop()}`;

export default function AccountDeletionPage() {
  const data = useLoaderData<typeof loader>();
  const { t, lang } = useT();
  const shopify = useAppBridge();
  const navigate = useNavigate();
  const locked = !hasPlan(data.plan, "advanced");
  const fetcher = useFetcher<ActionData>({ key: "account-deletion" });
  const [saved, setSaved] = useState<DeletionSettings>(data.settings);
  const [form, setForm] = useState<DeletionSettings>(data.settings);
  const [toApprove, setToApprove] = useState<Row | null>(null);
  const handled = useRef(new Set<unknown>());
  const dirty =
    JSON.stringify(cleanDeletionSettings(form)) !== JSON.stringify(saved);
  const busy = fetcher.state !== "idle";
  const busyIntent = busy ? (fetcher.json as any)?.intent : null;
  const busyId = busy ? (fetcher.json as any)?.id : null;

  const send = (body: Record<string, unknown>) =>
    fetcher.submit(body as any, {
      method: "post",
      encType: "application/json",
    });

  useEffect(() => {
    const d = fetcher.data;
    if (fetcher.state !== "idle" || !d || handled.current.has(d)) return;
    handled.current.add(d);
    if (!d.ok) {
      const known = ["locked", "not_found", "unknown"].includes(d.error);
      shopify.toast.show(
        known
          ? t(`accountDeletion.errors.${d.error}`)
          : t("accountDeletion.errors.shopify", { message: d.error }),
        {
          isError: true,
          duration: 8000,
        },
      );
      return;
    }
    if (d.intent === "editor" && d.url) {
      window.open(d.url, "_top");
      return;
    }
    if (d.intent === "save" && d.settings) {
      setSaved(d.settings);
      setForm(d.settings);
    }
    setToApprove(null);
    shopify.toast.show(t(`accountDeletion.done.${d.intent}`));
  }, [fetcher.state, fetcher.data, shopify, t]);

  const set = <K extends keyof DeletionSettings>(
    k: K,
    v: DeletionSettings[K],
  ) => setForm((f) => ({ ...f, [k]: v }));

  const renderRow = (r: Row, i: number, actions: boolean) => (
    <Box
      key={r.id}
      paddingBlock="300"
      borderBlockStartWidth={i ? "025" : "0"}
      borderColor="border"
    >
      <BlockStack gap="200">
        <InlineStack align="space-between" blockAlign="center" gap="300">
          <InlineStack gap="200" blockAlign="center">
            <Badge tone={STATUS_TONE[r.status]}>
              {t(`accountDeletion.status.${r.status}`)}
            </Badge>
            <Button
              variant="plain"
              url={customerAdminUrl(r.customerId)}
              target="_top"
            >
              {r.customerName ||
                r.customerEmail ||
                t("accountDeletion.customer")}
            </Button>
            {r.customerName && r.customerEmail ? (
              <Text as="span" tone="subdued">
                {r.customerEmail}
              </Text>
            ) : null}
          </InlineStack>
          <Text as="span" tone="subdued" variant="bodySm">
            {new Date(r.createdAt).toLocaleString(lang)}
          </Text>
        </InlineStack>
        {r.reason ? (
          <Text as="p">
            {t("accountDeletion.reason", { reason: r.reason })}
          </Text>
        ) : null}
        {r.note === "b2b_review" ? (
          <Text as="p" tone="subdued">
            {t("accountDeletion.b2bNote")}
          </Text>
        ) : r.status === "failed" && r.note ? (
          <Text as="p" tone="critical">
            {t("accountDeletion.failedNote", { message: r.note })}
          </Text>
        ) : null}
        {actions ? (
          <InlineStack gap="200">
            {r.status === "pending" || r.status === "failed" ? (
              <>
                <Button
                  tone="critical"
                  variant="primary"
                  disabled={locked || !data.canErase || busy}
                  onClick={() => setToApprove(r)}
                >
                  {r.status === "failed"
                    ? t("accountDeletion.retry")
                    : t("accountDeletion.approve")}
                </Button>
                <Button
                  disabled={busy}
                  loading={busyIntent === "decline" && busyId === r.id}
                  onClick={() => send({ intent: "decline", id: r.id })}
                >
                  {t("accountDeletion.decline")}
                </Button>
              </>
            ) : null}
            {r.status === "erasing" ? (
              <Button
                disabled={busy}
                loading={busyIntent === "cancel" && busyId === r.id}
                onClick={() => send({ intent: "cancel", id: r.id })}
              >
                {t("accountDeletion.cancel")}
              </Button>
            ) : null}
          </InlineStack>
        ) : null}
      </BlockStack>
    </Box>
  );

  return (
    <Page
      title={t("accountDeletion.title")}
      subtitle={t("accountDeletion.subtitle")}
    >
      <Layout>
        {locked ? (
          <Layout.Section>
            <Banner
              tone="info"
              title={t("accountDeletion.lockedTitle")}
              action={{
                content: t("accountDeletion.seePlans"),
                onAction: () => navigate("/app/plans"),
              }}
            >
              <p>{t("accountDeletion.lockedBody")}</p>
            </Banner>
          </Layout.Section>
        ) : null}
        {!locked && !data.canErase ? (
          <Layout.Section>
            <Banner tone="warning" title={t("accountDeletion.scopeTitle")}>
              <p>{t("accountDeletion.scopeBody")}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.Section>
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingMd">
                  {t("accountDeletion.settingsTitle")}
                </Text>
                <Checkbox
                  label={t("accountDeletion.enabled")}
                  helpText={t("accountDeletion.enabledHelp")}
                  checked={form.enabled}
                  disabled={locked}
                  onChange={(v) => set("enabled", v)}
                />
                <Select
                  label={t("accountDeletion.mode")}
                  options={[
                    {
                      label: t("accountDeletion.modes.review"),
                      value: "review",
                    },
                    {
                      label: t("accountDeletion.modes.automatic"),
                      value: "automatic",
                    },
                  ]}
                  value={form.mode}
                  disabled={locked}
                  helpText={
                    form.mode === "review"
                      ? t("accountDeletion.modes.reviewHelp")
                      : t("accountDeletion.modes.automaticHelp")
                  }
                  onChange={(v) =>
                    set("mode", v === "automatic" ? "automatic" : "review")
                  }
                />
                <Checkbox
                  label={t("accountDeletion.blockOpenOrders")}
                  helpText={t("accountDeletion.blockOpenOrdersHelp")}
                  checked={form.blockOpenOrders}
                  disabled={locked}
                  onChange={(v) => set("blockOpenOrders", v)}
                />
                <Checkbox
                  label={t("accountDeletion.hideB2b")}
                  helpText={t("accountDeletion.hideB2bHelp")}
                  checked={form.hideB2b}
                  disabled={locked}
                  onChange={(v) => set("hideB2b", v)}
                />
                <Checkbox
                  label={t("accountDeletion.reviewB2b")}
                  helpText={t("accountDeletion.reviewB2bHelp")}
                  checked={form.reviewB2b}
                  disabled={locked || form.mode === "review" || form.hideB2b}
                  onChange={(v) => set("reviewB2b", v)}
                />
                <TextField
                  label={t("accountDeletion.message")}
                  helpText={t("accountDeletion.messageHelp")}
                  placeholder={t("accountDeletion.messagePlaceholder")}
                  value={form.message}
                  disabled={locked}
                  multiline={3}
                  maxLength={DELETION_LIMITS.message}
                  showCharacterCount
                  autoComplete="off"
                  onChange={(v) => set("message", v)}
                />
                <InlineStack align="end" gap="200">
                  <Button
                    disabled={!dirty || busy}
                    onClick={() => setForm(saved)}
                  >
                    {t("accountDeletion.discard")}
                  </Button>
                  <Button
                    variant="primary"
                    disabled={locked || !dirty}
                    loading={busyIntent === "save"}
                    onClick={() => send({ intent: "save", settings: form })}
                  >
                    {t("accountDeletion.save")}
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="300">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingMd">
                    {t("accountDeletion.waitingTitle")}
                  </Text>
                  {data.waiting.length ? (
                    <Badge tone="attention">
                      {String(data.waiting.length)}
                    </Badge>
                  ) : null}
                </InlineStack>
                {data.waiting.length ? (
                  <div>{data.waiting.map((r, i) => renderRow(r, i, true))}</div>
                ) : (
                  <Text as="p" tone="subdued">
                    {t("accountDeletion.noneWaiting")}
                  </Text>
                )}
              </BlockStack>
            </Card>

            {data.recent.length ? (
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    {t("accountDeletion.recentTitle")}
                  </Text>
                  <div>{data.recent.map((r, i) => renderRow(r, i, true))}</div>
                </BlockStack>
              </Card>
            ) : null}
          </BlockStack>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  {t("accountDeletion.setupTitle")}
                </Text>
                <List type="number">
                  <List.Item>{t("accountDeletion.setup1")}</List.Item>
                  <List.Item>{t("accountDeletion.setup2")}</List.Item>
                  <List.Item>{t("accountDeletion.setup3")}</List.Item>
                </List>
                <Button
                  loading={busyIntent === "editor"}
                  onClick={() => send({ intent: "editor" })}
                >
                  {t("accountDeletion.openEditor")}
                </Button>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">
                  {t("accountDeletion.howTitle")}
                </Text>
                <Text as="p" tone="subdued">
                  {t("accountDeletion.how1")}
                </Text>
                <Text as="p" tone="subdued">
                  {t("accountDeletion.how2")}
                </Text>
                <Text as="p" tone="subdued">
                  {t("accountDeletion.how3")}
                </Text>
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>

      <Modal
        open={!!toApprove}
        onClose={() => setToApprove(null)}
        title={t("accountDeletion.confirmTitle", {
          name:
            toApprove?.customerName ||
            toApprove?.customerEmail ||
            t("accountDeletion.customer"),
        })}
        primaryAction={{
          content: t("accountDeletion.confirmAction"),
          destructive: true,
          loading: busyIntent === "approve",
          onAction: () =>
            toApprove && send({ intent: "approve", id: toApprove.id }),
        }}
        secondaryActions={[
          {
            content: t("accountDeletion.keep"),
            onAction: () => setToApprove(null),
          },
        ]}
      >
        <Modal.Section>
          <Text as="p">{t("accountDeletion.confirmBody")}</Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
