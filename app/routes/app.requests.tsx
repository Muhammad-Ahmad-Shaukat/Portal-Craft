import { useEffect, useRef } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData, useSearchParams } from "@remix-run/react";
import { Badge, BlockStack, Box, Button, Card, EmptyState, InlineStack, Page, Select, Tabs, Text } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

const TABS = [
  { id: "open", content: "New" },
  { id: "in_progress", content: "In progress" },
  { id: "resolved", content: "Done" },
  { id: "all", content: "All" },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const status = new URL(request.url).searchParams.get("status") || "open";
  const [requests, counts, changes] = await Promise.all([
    prisma.supportRequest.findMany({
      where: { shop: session.shop, ...(status !== "all" ? { status } : {}) },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.supportRequest.groupBy({ by: ["status"], where: { shop: session.shop }, _count: true }),
    prisma.orderChange.findMany({ where: { shop: session.shop }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  return json({
    status,
    requests,
    changes,
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count])),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const status = String(form.get("status"));
  if (!["open", "in_progress", "resolved"].includes(status)) return json({ ok: false });
  await prisma.supportRequest.updateMany({ where: { id: String(form.get("id")), shop: session.shop }, data: { status } });
  return json({ ok: true, message: `Marked as ${STATUS_LABEL[status]}` });
};

const STATUS_LABEL: Record<string, string> = { open: "New", in_progress: "In progress", resolved: "Done" };

/** Each request has its own fetcher, so changing several quickly never cancels another one. */
function StatusPicker({ id, status }: { id: string; status: string }) {
  const fetcher = useFetcher<{ ok?: boolean; message?: string }>({ key: `request-${id}` });
  const shopify = useAppBridge();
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
        label="Status"
        labelInline
        options={Object.entries(STATUS_LABEL).map(([v, label]) => ({ label, value: v }))}
        value={value}
        disabled={fetcher.state !== "idle"}
        onChange={(v) => fetcher.submit({ id, status: v }, { method: "post" })}
      />
    </Box>
  );
}

const KIND: Record<string, { label: string; tone: "info" | "attention" | "warning" }> = {
  return: { label: "Return", tone: "warning" },
  exchange: { label: "Exchange", tone: "attention" },
  support: { label: "Help", tone: "info" },
};

const orderAdminUrl = (gid: string) => `shopify:admin/orders/${gid.split("/").pop()}`;
const customerAdminUrl = (gid: string) => `shopify:admin/customers/${gid.split("/").pop()}`;

export default function Requests() {
  const { requests, counts, status, changes } = useLoaderData<typeof loader>();
  const [, setParams] = useSearchParams();
  const selected = Math.max(0, TABS.findIndex((t) => t.id === status));

  return (
    <Page title="Customer requests" subtitle="Returns, exchanges and questions sent from your customers' account pages">
      <BlockStack gap="400">
        <Card padding="0">
          <Tabs
            tabs={TABS.map((t) => ({
              ...t,
              badge: t.id !== "all" && counts[t.id] ? String(counts[t.id]) : undefined,
            }))}
            selected={selected}
            onSelect={(i) => setParams({ status: TABS[i].id })}
          />
          {requests.length === 0 ? (
            <EmptyState heading="Nothing here" image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png">
              <p>
                {status === "open"
                  ? "You're all caught up! New requests from the Returns & support page will appear here."
                  : "No requests in this list."}
              </p>
            </EmptyState>
          ) : (
            requests.map((r, i) => (
              <Box key={r.id} padding="400" borderBlockStartWidth={i ? "025" : "0"} borderColor="border">
                <BlockStack gap="200">
                  <InlineStack align="space-between" blockAlign="center" gap="300">
                    <InlineStack gap="200" blockAlign="center">
                      <Badge tone={KIND[r.kind]?.tone ?? "info"}>{KIND[r.kind]?.label ?? r.kind}</Badge>
                      <Button variant="plain" url={customerAdminUrl(r.customerId)} target="_top">
                        {r.customerName || "Customer"}
                      </Button>
                      {r.orderName ? (
                        <Text as="span" tone="subdued">
                          · Order {r.orderName}
                        </Text>
                      ) : null}
                    </InlineStack>
                    <Text as="span" tone="subdued" variant="bodySm">
                      {new Date(r.createdAt).toLocaleString()}
                    </Text>
                  </InlineStack>
                  {r.reason ? (
                    <Text as="p" variant="headingSm">
                      {r.reason}
                    </Text>
                  ) : null}
                  <Text as="p">{r.message}</Text>
                  <InlineStack gap="300" blockAlign="end">
                    <StatusPicker id={r.id} status={r.status} />
                    {r.customerEmail ? (
                      <Button url={`mailto:${r.customerEmail}?subject=${encodeURIComponent(`Re: your ${KIND[r.kind]?.label.toLowerCase() ?? ""} request`)}`} target="_blank">
                        Reply by email
                      </Button>
                    ) : null}
                  </InlineStack>
                </BlockStack>
              </Box>
            ))
          )}
        </Card>

        {changes.length ? (
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                Recent self-service order changes
              </Text>
              {changes.map((c) => (
                <InlineStack key={c.id} align="space-between">
                  <Text as="span">
                    {c.action === "cancel" ? "❌ Cancelled" : "📍 Changed address on"}{" "}
                    <Button variant="plain" url={orderAdminUrl(c.orderId)} target="_top">
                      {c.orderName || "order"}
                    </Button>
                  </Text>
                  <Text as="span" tone="subdued" variant="bodySm">
                    {new Date(c.createdAt).toLocaleString()}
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
