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
  InlineStack,
  Layout,
  Page,
  Text,
  TextField,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { hasPlan, type PlanId } from "../lib/plans";
import {
  checkWebhookUrl,
  deliverOrderWebhook,
  newWebhookSecret,
  sampleOrder,
  trimDeliveries,
} from "../lib/order-webhook.server";
import { processJob, retryFailed } from "../lib/order-queue.server";
import { useT } from "../i18n/react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const s = await getShop(session.shop);
  const deliveries = await prisma.webhookDelivery.findMany({
    where: { shop: session.shop },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, orderName: true, test: true, ok: true, status: true, error: true, durationMs: true, attempt: true, createdAt: true },
  });
  const [waiting, failed] = await Promise.all([
    prisma.orderWebhookJob.count({ where: { shop: session.shop, status: { in: ["pending", "processing"] } } }),
    prisma.orderWebhookJob.findMany({
      where: { shop: session.shop, status: "failed" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, orderName: true, attempts: true, lastError: true, lastStatus: true, createdAt: true },
    }),
  ]);
  return json({
    plan: s.plan as PlanId,
    url: s.orderWebhookUrl ?? "",
    enabled: s.orderWebhookEnabled,
    secret: s.orderWebhookSecret ?? "",
    deliveries,
    queue: { waiting, failed },
  });
};

type ActionData =
  | { intent: "save"; ok: true }
  | { intent: "rotate"; ok: true }
  | { intent: "retry"; ok: true; count: number }
  | { intent: "test"; ok: boolean; status: number | null; error: string | null }
  | { intent: string; ok: false; error: string };

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  const s = await getShop(shop);
  const b = await request.json();
  const intent = String(b.intent || "");
  if (!hasPlan(s.plan as PlanId, "premium")) return json<ActionData>({ intent, ok: false, error: "locked" });

  if (intent === "save") {
    const url = String(b.url || "").trim();
    const enabled = Boolean(b.enabled);
    if (url) {
      const problem = await checkWebhookUrl(url);
      if (problem) return json<ActionData>({ intent, ok: false, error: `url_${problem}` });
    }
    await prisma.shop.update({
      where: { shop },
      data: {
        orderWebhookUrl: url || null,
        orderWebhookEnabled: Boolean(url) && enabled,
        orderWebhookSecret: s.orderWebhookSecret || (url ? newWebhookSecret() : null),
      },
    });
    return json<ActionData>({ intent, ok: true });
  }

  if (intent === "rotate") {
    await prisma.shop.update({ where: { shop }, data: { orderWebhookSecret: newWebhookSecret() } });
    return json<ActionData>({ intent, ok: true });
  }

  if (intent === "retry") {
    const jobId = b.jobId ? String(b.jobId) : undefined;
    const count = await retryFailed(shop, jobId);
    // Send a few straight away; the queue (cron every 5 minutes) sends the rest
    const ids = await prisma.orderWebhookJob.findMany({
      where: { shop, status: "pending", ...(jobId ? { id: jobId } : {}) },
      orderBy: { createdAt: "asc" },
      take: 10,
      select: { id: true },
    });
    for (const { id } of ids) await processJob(id);
    return json<ActionData>({ intent, ok: true, count });
  }

  if (intent === "test") {
    if (!s.orderWebhookUrl || !s.orderWebhookSecret) return json<ActionData>({ intent, ok: false, error: "needUrl" });
    const order = sampleOrder(shop);
    const r = await deliverOrderWebhook({
      shop,
      url: s.orderWebhookUrl,
      secret: s.orderWebhookSecret,
      topic: "test",
      order,
      orderName: order.name,
    });
    await trimDeliveries(shop).catch(() => undefined);
    return json<ActionData>({ intent, ok: r.ok, status: r.status, error: r.error });
  }

  return json<ActionData>({ intent, ok: false, error: "unknown" }, { status: 400 });
};

export default function Webhooks() {
  const data = useLoaderData<typeof loader>();
  const { t, lang } = useT();
  const shopify = useAppBridge();
  const locked = !hasPlan(data.plan, "premium");
  const save = useFetcher<ActionData>({ key: "webhook-save" });
  const rotate = useFetcher<ActionData>({ key: "webhook-rotate" });
  const test = useFetcher<ActionData>({ key: "webhook-test" });
  const retry = useFetcher<ActionData>({ key: "webhook-retry" });
  const [url, setUrl] = useState(data.url);
  const [enabled, setEnabled] = useState(data.url ? data.enabled : true);
  const [urlError, setUrlError] = useState<string | undefined>();
  const handled = useRef(new Set<unknown>());
  const dirty = url.trim() !== data.url || (Boolean(url.trim()) && enabled !== data.enabled);

  // Show one toast / error per server reply
  useEffect(() => {
    for (const f of [save, rotate, test, retry]) {
      const d = f.data;
      if (f.state !== "idle" || !d || handled.current.has(d)) continue;
      handled.current.add(d);
      if (d.intent === "save") {
        if (d.ok) {
          setUrlError(undefined);
          shopify.toast.show(t("webhooks.saved"));
        } else if ("error" in d && d.error) {
          setUrlError(t(`webhooks.errors.${d.error}`));
        }
      } else if (d.intent === "retry" && d.ok) {
        shopify.toast.show(t("webhooks.queue.retried", { count: "count" in d ? d.count : 0 }));
      } else if (d.intent === "rotate" && d.ok) {
        shopify.toast.show(t("webhooks.secret.rotated"));
      } else if (d.intent === "test") {
        if (d.ok) shopify.toast.show(t("webhooks.test.ok", { status: "status" in d ? (d.status ?? "") : "" }));
        else if ("error" in d && d.error === "needUrl") shopify.toast.show(t("webhooks.test.needUrl"), { isError: true });
        else
          shopify.toast.show(t("webhooks.test.failed", { reason: t(`webhooks.errors.${("error" in d && d.error) || "network"}`) }), {
            isError: true,
            duration: 8000,
          });
      }
    }
  }, [save.state, save.data, rotate.state, rotate.data, test.state, test.data, retry.state, retry.data, shopify, t]);

  const post = (f: typeof save, body: Record<string, unknown>) =>
    f.submit(JSON.stringify(body) as any, { method: "post", encType: "application/json" });

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(data.secret);
      shopify.toast.show(t("webhooks.secret.copied"));
    } catch {
      (document.getElementById("webhook-secret") as HTMLInputElement | null)?.select();
    }
  };

  return (
    <Page
      title={t("webhooks.title")}
      subtitle={t("webhooks.subtitle")}
      titleMetadata={<Badge tone="magic">{t("webhooks.premiumBadge")}</Badge>}
    >
      <Layout>
        {locked ? (
          <Layout.Section>
            <Banner tone="info" action={{ content: t("common.seePlans"), url: "/app/plans" }}>
              <p>{t("webhooks.locked")}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.AnnotatedSection title={t("webhooks.endpoint.title")} description={t("webhooks.endpoint.description")}>
          <Card>
            <BlockStack gap="400">
              <TextField
                label={t("webhooks.endpoint.urlLabel")}
                type="url"
                autoComplete="off"
                placeholder="https://example.com/webhooks/orders"
                helpText={t("webhooks.endpoint.urlHelp")}
                value={url}
                onChange={(v) => {
                  setUrl(v);
                  setUrlError(undefined);
                }}
                error={urlError}
                disabled={locked}
              />
              <Checkbox
                label={t("webhooks.endpoint.enabled")}
                checked={enabled}
                onChange={setEnabled}
                disabled={locked || !url.trim()}
              />
              <InlineStack align="end">
                <Button
                  variant="primary"
                  disabled={locked || !dirty}
                  loading={save.state !== "idle"}
                  onClick={() => post(save, { intent: "save", url, enabled })}
                >
                  {t("common.save")}
                </Button>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("webhooks.secret.title")} description={t("webhooks.secret.description")}>
          <Card>
            {data.secret ? (
              <BlockStack gap="300">
                <TextField
                  id="webhook-secret"
                  label={t("webhooks.secret.label")}
                  value={data.secret}
                  readOnly
                  autoComplete="off"
                  monospaced
                  connectedRight={<Button onClick={copySecret}>{t("webhooks.secret.copy")}</Button>}
                />
                <InlineStack>
                  <Button
                    variant="plain"
                    tone="critical"
                    disabled={locked}
                    loading={rotate.state !== "idle"}
                    onClick={() => {
                      if (window.confirm(t("webhooks.secret.rotateConfirm"))) post(rotate, { intent: "rotate" });
                    }}
                  >
                    {t("webhooks.secret.rotate")}
                  </Button>
                </InlineStack>
              </BlockStack>
            ) : (
              <Text as="p" tone="subdued">
                {t("webhooks.secret.none")}
              </Text>
            )}
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("webhooks.test.title")} description={t("webhooks.test.description")}>
          <Card>
            <InlineStack gap="300" blockAlign="center">
              <Button
                disabled={locked || !data.url}
                loading={test.state !== "idle"}
                onClick={() => post(test, { intent: "test" })}
              >
                {t("webhooks.test.button")}
              </Button>
              {!data.url ? (
                <Text as="span" tone="subdued">
                  {t("webhooks.test.needUrl")}
                </Text>
              ) : null}
            </InlineStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("webhooks.queue.title")} description={t("webhooks.queue.description")}>
          <Card>
            <BlockStack gap="300">
              <InlineStack gap="200">
                <Badge tone={data.queue.waiting ? "attention" : undefined}>
                  {t("webhooks.queue.waiting", { count: data.queue.waiting })}
                </Badge>
                <Badge tone={data.queue.failed.length ? "critical" : "success"}>
                  {t("webhooks.queue.failed", { count: data.queue.failed.length })}
                </Badge>
              </InlineStack>
              {data.queue.failed.length ? (
                <BlockStack gap="200">
                  {data.queue.failed.map((j) => (
                    <InlineStack key={j.id} align="space-between" blockAlign="center" gap="200" wrap={false}>
                      <BlockStack gap="050">
                        <Text as="span" fontWeight="semibold">
                          {j.orderName || "—"}
                        </Text>
                        <Text as="span" tone="subdued" variant="bodySm">
                          {new Date(j.createdAt).toLocaleString(lang)} · {t("webhooks.queue.tries", { count: j.attempts })}
                          {j.lastError ? ` · ${t(`webhooks.errors.${j.lastError}`)}` : ""}
                        </Text>
                      </BlockStack>
                      <Button
                        size="slim"
                        disabled={locked}
                        onClick={() => post(retry, { intent: "retry", jobId: j.id })}
                      >
                        {t("webhooks.queue.retry")}
                      </Button>
                    </InlineStack>
                  ))}
                  <InlineStack>
                    <Button disabled={locked} loading={retry.state !== "idle"} onClick={() => post(retry, { intent: "retry" })}>
                      {t("webhooks.queue.retryAll")}
                    </Button>
                  </InlineStack>
                </BlockStack>
              ) : (
                <Text as="p" tone="subdued">
                  {t("webhooks.queue.allGood")}
                </Text>
              )}
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("webhooks.log.title")} description={t("webhooks.log.description")}>
          <Card padding="0">
            {data.deliveries.length === 0 ? (
              <Box padding="400">
                <Text as="p" tone="subdued">
                  {t("webhooks.log.empty")}
                </Text>
              </Box>
            ) : (
              <BlockStack>
                {data.deliveries.map((d, i) => (
                  <Box
                    key={d.id}
                    padding="300"
                    paddingInline="400"
                    borderBlockStartWidth={i ? "025" : undefined}
                    borderColor="border"
                  >
                    <InlineStack align="space-between" blockAlign="center" gap="200" wrap={false}>
                      <BlockStack gap="050">
                        <InlineStack gap="200" blockAlign="center">
                          <Text as="span" fontWeight="semibold">
                            {d.orderName || "—"}
                          </Text>
                          {d.test ? <Badge size="small">{t("webhooks.log.test")}</Badge> : null}
                          {d.attempt > 1 ? <Badge size="small">{t("webhooks.log.attempt", { n: d.attempt })}</Badge> : null}
                        </InlineStack>
                        <Text as="span" tone="subdued" variant="bodySm">
                          {new Date(d.createdAt).toLocaleString(lang)} · {t("webhooks.log.time", { ms: d.durationMs })}
                        </Text>
                        {!d.ok && d.error ? (
                          <Text as="span" tone="critical" variant="bodySm">
                            {t(`webhooks.errors.${d.error}`)}
                          </Text>
                        ) : null}
                      </BlockStack>
                      <Badge tone={d.ok ? "success" : "critical"}>
                        {`${d.ok ? t("webhooks.log.success") : t("webhooks.log.failed")}${d.status ? ` · ${d.status}` : ""}`}
                      </Badge>
                    </InlineStack>
                  </Box>
                ))}
              </BlockStack>
            )}
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("webhooks.dev.title")} description={t("webhooks.dev.description")}>
          <Card>
            <BlockStack gap="300">
              <Text as="p">{t("webhooks.dev.headers")}</Text>
              <Box background="bg-surface-secondary" padding="300" borderRadius="200">
                <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: 12, lineHeight: 1.6 }}>
                  {[
                    "Content-Type: application/json",
                    "X-AccountCraft-Topic: orders/create",
                    "X-AccountCraft-Shop-Domain: your-store.myshopify.com",
                    "X-AccountCraft-Webhook-Id: <unique id>",
                    "X-AccountCraft-Hmac-Sha256: <signature>",
                  ].join("\n")}
                </pre>
              </Box>
              <Text as="p">{t("webhooks.dev.body")}</Text>
              <Text as="p">{t("webhooks.dev.verify")}</Text>
              <Box background="bg-surface-secondary" padding="300" borderRadius="200">
                <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontSize: 12, lineHeight: 1.6 }}>
                  {[
                    "// Node.js",
                    'const crypto = require("crypto");',
                    "const expected = crypto",
                    '  .createHmac("sha256", process.env.ACCOUNTCRAFT_SECRET)',
                    "  .update(rawBody, \"utf8\")",
                    '  .digest("base64");',
                    'const valid = expected === req.headers["x-accountcraft-hmac-sha256"];',
                  ].join("\n")}
                </pre>
              </Box>
              <Text as="p" tone="subdued">
                {t("webhooks.dev.retries")}
              </Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}
