import { useEffect, useRef } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate, useSearchParams } from "@remix-run/react";
import { Badge, Banner, BlockStack, Box, Button, Card, EmptyState, InlineStack, Page, Select, Tabs, Text } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { makeT } from "../i18n/core";
import { adminLang } from "../i18n/server";
import { useT } from "../i18n/react";

/** Tab ids; labels are requests.status.<id> */
const TABS = ["open", "in_progress", "resolved", "all"];

/** Statuses a request can be set to; labels are requests.status.<id> */
const STATUSES = ["open", "in_progress", "resolved"];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const status = new URL(request.url).searchParams.get("status") || "open";
  const [requests, counts, changes, deletions] = await Promise.all([
    prisma.supportRequest.findMany({
      where: { shop: session.shop, ...(status !== "all" ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.supportRequest.groupBy({ by: ["status"], where: { shop: session.shop }, _count: true }),
    prisma.orderChange.findMany({ where: { shop: session.shop }, orderBy: { createdAt: "desc" }, take: 10 }),
    // Account deletion requests live on their own screen; point to them from here
    prisma.accountDeletion.count({ where: { shop: session.shop, status: { in: ["pending", "failed"] } } }),
  ]);
  return json({
    status,
    requests,
    changes,
    deletions,
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count])),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const status = String(form.get("status"));
  if (!STATUSES.includes(status)) return json({ ok: false });
  await prisma.supportRequest.updateMany({ where: { id: String(form.get("id")), shop: session.shop }, data: { status } });
  const t = makeT(adminLang(request, await getShop(session.shop)));
  return json({ ok: true, message: t("requests.markedAs", { status: t(`requests.status.${status}`) }) });
};

/** Each request has its own fetcher, so changing several quickly never cancels another one. */
function StatusPicker({ id, status }: { id: string; status: string }) {
  const fetcher = useFetcher<{ ok?: boolean; message?: string }>({ key: `request-${id}` });
  const shopify = useAppBridge();
  const { t } = useT();
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.message && handled.current !== fetcher.data) {
      handled.current = fetcher.data;
      shopify.toast.show(fetcher.data.message);
    }
  }, [fetcher.state, fetcher.data, shopify]);
  // Show the new value straight away while it saves
  const value = String(fetcher.formData?.get("status") ?? status);
  return (
    <Box minWidth="180px">
      <Select
        label={t("requests.statusLabel")}
        labelInline
        options={STATUSES.map((v) => ({ label: t(`requests.status.${v}`), value: v }))}
        value={value}
        disabled={fetcher.state !== "idle"}
        onChange={(v) => fetcher.submit({ id, status: v }, { method: "post" })}
      />
    </Box>
  );
}

/** Badge tone per request kind; labels are requests.kind.<kind> */
const KIND_TONE: Record<string, "info" | "attention" | "warning"> = {
  return: "warning",
  exchange: "attention",
  support: "info",
};

const orderAdminUrl = (gid: string) => `shopify:admin/orders/${gid.split("/").pop()}`;
const customerAdminUrl = (gid: string) => `shopify:admin/customers/${gid.split("/").pop()}`;

export default function Requests() {
  const { requests, counts, status, changes, deletions } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const { t, lang } = useT();
  const [, setParams] = useSearchParams();
  const selected = Math.max(0, TABS.indexOf(status));

  return (
    <Page title={t("requests.title")} subtitle={t("requests.subtitle")}>
      <BlockStack gap="400">
        {deletions ? (
          <Banner
            tone="warning"
            title={t("requests.deletionBanner", { count: deletions })}
            action={{ content: t("requests.deletionReview"), onAction: () => navigate("/app/account-deletion") }}
          />
        ) : null}
        <Card padding="0">
          <Tabs
            tabs={TABS.map((id) => ({
              id,
              content: t(`requests.status.${id}`),
              badge: id !== "all" && counts[id] ? String(counts[id]) : undefined,
            }))}
            selected={selected}
            onSelect={(i) => setParams({ status: TABS[i] })}
          />
          {requests.length === 0 ? (
            <EmptyState heading={t("requests.empty.heading")} image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png">
              <p>{status === "open" ? t("requests.empty.caughtUp") : t("requests.empty.noneInList")}</p>
            </EmptyState>
          ) : (
            requests.map((r, i) => {
              const known = r.kind in KIND_TONE;
              return (
                <Box key={r.id} padding="400" borderBlockStartWidth={i ? "025" : "0"} borderColor="border">
                  <BlockStack gap="200">
                    <InlineStack align="space-between" blockAlign="center" gap="300">
                      <InlineStack gap="200" blockAlign="center">
                        <Badge tone={KIND_TONE[r.kind] ?? "info"}>{known ? t(`requests.kind.${r.kind}`) : r.kind}</Badge>
                        <Button variant="plain" url={customerAdminUrl(r.customerId)} target="_top">
                          {r.customerName || t("requests.customer")}
                        </Button>
                        {r.orderName ? (
                          <Text as="span" tone="subdued">
                            {t("requests.order", { name: r.orderName })}
                          </Text>
                        ) : null}
                      </InlineStack>
                      <Text as="span" tone="subdued" variant="bodySm">
                        {new Date(r.createdAt).toLocaleString(lang)}
                      </Text>
                    </InlineStack>
                    {r.reason ? (
                      <Text as="p" variant="headingSm">
                        {r.reason}
                      </Text>
                    ) : null}
                    <div className="ac-message">
                      <Text as="p">{r.message}</Text>
                    </div>
                    <InlineStack gap="300" blockAlign="end">
                      <StatusPicker id={r.id} status={r.status} />
                      {r.customerEmail ? (
                        <Button
                          url={`mailto:${r.customerEmail}?subject=${encodeURIComponent(
                            t(`requests.emailSubject.${known ? r.kind : "other"}`),
                          )}`}
                          target="_blank"
                        >
                          {t("requests.replyByEmail")}
                        </Button>
                      ) : null}
                    </InlineStack>
                  </BlockStack>
                </Box>
              );
            })
          )}
        </Card>

        {changes.length ? (
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                {t("requests.changes.title")}
              </Text>
              {changes.map((c) => (
                <InlineStack key={c.id} align="space-between">
                  <Text as="span">
                    {c.action === "cancel" ? t("requests.changes.cancelled") : t("requests.changes.addressChanged")}{" "}
                    <Button variant="plain" url={orderAdminUrl(c.orderId)} target="_top">
                      {c.orderName || t("requests.changes.order")}
                    </Button>
                  </Text>
                  <Text as="span" tone="subdued" variant="bodySm">
                    {new Date(c.createdAt).toLocaleString(lang)}
                  </Text>
                </InlineStack>
              ))}
            </BlockStack>
          </Card>
        ) : null}
      </BlockStack>
    </Page>
  );
}
