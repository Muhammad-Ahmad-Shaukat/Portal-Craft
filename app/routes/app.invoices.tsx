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
  Collapsible,
  Checkbox,
  ChoiceList,
  InlineStack,
  Layout,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DeleteIcon,
  PlusIcon,
} from "@shopify/polaris-icons";
import { SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getShop } from "../models/shop.server";
import { hasPlan, type PlanId } from "../lib/plans";
import {
  BUILTIN_SOURCES,
  FIELD_TYPES,
  INVOICE_LIMITS,
  cleanColumns,
  cleanFields,
  docSafeFields,
  parseMetafieldSource,
  type FieldValues,
  type InvoiceColumn,
  type InvoiceField,
} from "../lib/invoice-module";
import {
  getInvoiceSettings,
  resolveOrder,
  rotateApiKey,
  saveInvoiceSettings,
} from "../lib/invoice-module.server";
import {
  checkTemplate,
  invoiceContext,
  renderInvoiceTemplate,
  STARTER_TEMPLATE,
} from "../lib/invoice-template.server";
import { getInvoiceOrder } from "../lib/orders.server";
import { INVOICE_LABELS } from "../i18n/customer";
import { normalizeLang } from "../i18n/core";
import { useT } from "../i18n/react";
import prisma from "../db.server";
import { usageToday } from "../lib/api-auth.server";
import {
  API_LIMITS,
  ORDER_SOURCES,
  parseSources,
  serializeSources,
  usesOrdersApi,
  usesShopifyOrders,
  type OrderSource,
} from "../lib/external-orders";
import { OrdersApiGuide } from "../components/OrdersApiGuide";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const [s, settings, usedToday, stored] = await Promise.all([
    getShop(session.shop),
    getInvoiceSettings(session.shop),
    usageToday(session.shop),
    prisma.externalOrder.count({ where: { shop: session.shop } }),
  ]);
  const appUrl = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  return json({
    plan: s.plan as PlanId,
    columns: settings.columns,
    fields: settings.fields,
    hasKey: settings.hasKey,
    apiKeyHint: settings.apiKeyHint,
    template: settings.template ?? "",
    templateEnabled: settings.templateEnabled,
    starter: STARTER_TEMPLATE,
    apiUrl: `${appUrl}/api/v1/invoice-fields`,
    appUrl,
    shop: session.shop,
    orderSources: parseSources(settings.orderSource),
    usedToday,
    stored,
  });
};

type ActionData =
  | { intent: "save"; ok: true }
  | { intent: "save"; ok: false; error: string; templateError?: string }
  | { intent: "key"; ok: true; key: string }
  | { intent: "preview"; ok: true; html: string }
  | { intent: "preview"; ok: false; error: string }
  | { intent: string; ok: false; error: string };

/** Sample order for the preview when no real order is picked */
function sampleData(shopName: string) {
  const m = (amount: string) => ({
    shopMoney: { amount, currencyCode: "USD" },
  });
  return {
    shop: {
      name: shopName,
      email: "hello@example.com",
      billingAddress: {
        address1: "1 Example Street",
        city: "Example City",
        zip: "10001",
        country: "United States",
      },
    },
    order: {
      id: "gid://shopify/Order/1",
      name: "#1001",
      poNumber: "PO-4471",
      processedAt: new Date().toISOString(),
      email: "buyer@example.com",
      note: "",
      displayFinancialStatus: "PAID",
      customer: { displayName: "Sample Buyer" },
      billingAddress: {
        name: "Sample Buyer",
        company: "Example Ltd",
        address1: "2 Market Road",
        city: "Example City",
        zip: "10002",
        country: "United States",
      },
      shippingAddress: {
        name: "Sample Buyer",
        address1: "2 Market Road",
        city: "Example City",
        zip: "10002",
        country: "United States",
      },
      lineItems: {
        nodes: [
          {
            title: "Office chair",
            variantTitle: "Black",
            sku: "CH-1",
            quantity: 2,
            originalUnitPriceSet: m("149.00"),
            discountedTotalSet: m("298.00"),
          },
          {
            title: "Desk lamp",
            variantTitle: "",
            sku: "LA-2",
            quantity: 1,
            originalUnitPriceSet: m("39.00"),
            discountedTotalSet: m("39.00"),
          },
        ],
      },
      subtotalPriceSet: m("337.00"),
      totalDiscountsSet: m("0"),
      totalShippingPriceSet: m("15.00"),
      totalTaxSet: m("28.16"),
      totalPriceSet: m("380.16"),
      taxLines: [{ title: "Sales tax", rate: 0.08, priceSet: m("28.16") }],
    },
  };
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  const s = await getShop(shop);
  const b = await request.json();
  const intent = String(b.intent || "");
  if (!hasPlan(s.plan as PlanId, "premium"))
    return json<ActionData>({ intent, ok: false, error: "locked" });

  if (intent === "save") {
    const fields = cleanFields(b.fields);
    const columns = cleanColumns(b.columns, fields);
    const template = typeof b.template === "string" ? b.template : "";
    const templateEnabled =
      Boolean(b.templateEnabled) && Boolean(template.trim());
    if (template.trim()) {
      const err = checkTemplate(template);
      if (err)
        return json<ActionData>({
          intent,
          ok: false,
          error: "template",
          templateError: err,
        });
    }
    const orderSource = serializeSources(
      Array.isArray(b.orderSources) ? b.orderSources : [],
    );
    await saveInvoiceSettings(shop, {
      fields,
      columns,
      template: template.trim() ? template : null,
      templateEnabled,
      orderSource,
    });
    return json<ActionData>({ intent, ok: true });
  }

  if (intent === "key") {
    const key = await rotateApiKey(shop);
    return json<ActionData>({ intent, ok: true, key });
  }

  if (intent === "preview") {
    const template = String(b.template || "");
    const lang = normalizeLang(s.language || "en");
    const fields = cleanFields(b.fields);
    try {
      let data: any;
      let values: FieldValues = {};
      const ref = String(b.order || "").trim();
      if (ref) {
        const found = await resolveOrder(admin, ref);
        if (!found)
          return json<ActionData>({
            intent,
            ok: false,
            error: "orderNotFound",
          });
        data = await getInvoiceOrder(admin, found.id);
        values = (data?.order?.invoiceFields?.jsonValue as FieldValues) ?? {};
      } else {
        const shopName = shop.replace(".myshopify.com", "");
        data = sampleData(shopName);
        values = Object.fromEntries(
          fields
            .slice(0, 3)
            .map((f) => [
              f.key,
              f.type === "money" || f.type === "number"
                ? 120
                : `Sample ${f.label}`,
            ]),
        );
      }
      const html = await renderInvoiceTemplate(
        template,
        invoiceContext(data, fields, values, INVOICE_LABELS[lang], lang),
      );
      return json<ActionData>({ intent, ok: true, html });
    } catch (e: any) {
      return json<ActionData>({
        intent,
        ok: false,
        error: String(e?.message || e)
          .split("\n")[0]
          .slice(0, 300),
      });
    }
  }

  return json<ActionData>(
    { intent, ok: false, error: "unknown" },
    { status: 400 },
  );
};

const newId = () => Math.random().toString(36).slice(2, 8);

export default function InvoiceModule() {
  const data = useLoaderData<typeof loader>();
  const { t } = useT();
  const shopify = useAppBridge();
  const locked = !hasPlan(data.plan, "premium");
  const save = useFetcher<ActionData>({ key: "invoice-save" });
  const keyF = useFetcher<ActionData>({ key: "invoice-key" });
  const preview = useFetcher<ActionData>({ key: "invoice-preview" });

  const initial = {
    columns: data.columns,
    fields: data.fields,
    template: data.template,
    templateEnabled: data.templateEnabled,
    orderSources: data.orderSources,
  };
  const [saved, setSaved] = useState(initial);
  const [columns, setColumns] = useState<InvoiceColumn[]>(data.columns);
  const [fields, setFields] = useState<InvoiceField[]>(data.fields);
  const [template, setTemplate] = useState(data.template);
  const [templateEnabled, setTemplateEnabled] = useState(data.templateEnabled);
  const [orderSources, setOrderSources] = useState<OrderSource[]>(
    data.orderSources,
  );
  // Long sections start folded so the page stays easy to scan
  const [openOrders, setOpenOrders] = useState(false);
  const [openDesign, setOpenDesign] = useState(false);
  const [previewOrder, setPreviewOrder] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const handled = useRef(new Set<unknown>());
  const draft = { columns, fields, template, templateEnabled, orderSources };
  const external = usesOrdersApi(orderSources);
  const sourcesChanged =
    JSON.stringify(orderSources) !== JSON.stringify(data.orderSources);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    for (const f of [save, keyF, preview]) {
      const d = f.data;
      if (f.state !== "idle" || !d || handled.current.has(d)) continue;
      handled.current.add(d);
      if (d.intent === "save") {
        if (d.ok) {
          setSaved(draft);
          setTemplateError(null);
          shopify.toast.show(t("invoiceModule.saved"));
        } else if ("templateError" in d && d.templateError) {
          setTemplateError(d.templateError);
          shopify.toast.show(t("invoiceModule.design.fixErrors"), {
            isError: true,
          });
        } else if ("error" in d)
          shopify.toast.show(t("invoiceModule.errors.generic"), {
            isError: true,
          });
      } else if (d.intent === "key" && d.ok && "key" in d) {
        setNewKey(d.key);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    save.state,
    save.data,
    keyF.state,
    keyF.data,
    preview.state,
    preview.data,
  ]);

  const post = (f: typeof save, body: Record<string, unknown>) =>
    f.submit(JSON.stringify(body) as any, {
      method: "post",
      encType: "application/json",
    });
  const doSave = () => post(save, { intent: "save", ...draft });
  const discard = () => {
    setColumns(saved.columns);
    setFields(saved.fields);
    setTemplate(saved.template);
    setTemplateEnabled(saved.templateEnabled);
    setOrderSources(saved.orderSources);
  };
  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      shopify.toast.show(t("invoiceModule.orders.copied"));
    } catch {
      /* clipboard blocked: the text is on screen to select */
    }
  };

  // ---- columns
  const sourceOptions = [
    ...BUILTIN_SOURCES.map((src) => ({
      label: t(`invoiceModule.sources.${src}`),
      value: src,
    })),
    ...fields.map((f) => ({
      label: t("invoiceModule.columns.customField", { label: f.label }),
      value: `field:${f.key}`,
    })),
    { label: t("invoiceModule.columns.metafield"), value: "mf" },
  ];
  const setColumn = (i: number, patch: Partial<InvoiceColumn>) =>
    setColumns((cs) =>
      cs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)),
    );
  const moveColumn = (i: number, dir: -1 | 1) =>
    setColumns((cs) => {
      const next = [...cs];
      const j = i + dir;
      if (j < 0 || j >= next.length) return cs;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // ---- fields
  const setField = (i: number, patch: Partial<InvoiceField>) =>
    setFields((fs) => fs.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));

  const previewData =
    preview.data && preview.data.intent === "preview" ? preview.data : null;

  return (
    <Page
      title={t("invoiceModule.title")}
      subtitle={t("invoiceModule.subtitle")}
      titleMetadata={<Badge tone="magic">Premium</Badge>}
    >
      <SaveBar id="invoice-save-bar" open={dirty && !locked}>
        <button variant="primary" onClick={doSave}></button>
        <button onClick={discard}></button>
      </SaveBar>
      <Layout>
        {locked ? (
          <Layout.Section>
            <Banner
              tone="info"
              action={{ content: t("common.seePlans"), url: "/app/plans" }}
            >
              <p>{t("invoiceModule.locked")}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        {/* ---------------- Where the orders come from ---------------- */}
        <Layout.AnnotatedSection
          title={t("invoiceModule.source.title")}
          description={t("invoiceModule.source.description")}
        >
          <Card>
            <BlockStack gap="300">
              <ChoiceList
                title={t("invoiceModule.source.title")}
                titleHidden
                disabled={locked}
                allowMultiple
                choices={ORDER_SOURCES.map((src, i) => ({
                  value: src,
                  label: (
                    <InlineStack gap="200" blockAlign="center">
                      <Text
                        as="span"
                        fontWeight="semibold"
                      >{`${i + 1}. ${t(`invoiceModule.source.${src}.label`)}`}</Text>
                      {src === "shopify" ? (
                        <Badge>{t("invoiceModule.source.default")}</Badge>
                      ) : (
                        <Badge tone="info">
                          {t("invoiceModule.source.usesApi")}
                        </Badge>
                      )}
                    </InlineStack>
                  ),
                  helpText: t(`invoiceModule.source.${src}.help`),
                }))}
                selected={orderSources}
                // At least one source must stay on
                onChange={(v) => v.length && setOrderSources(parseSources(v))}
              />
              {usesShopifyOrders(orderSources) && external ? (
                <Banner tone="info">
                  <p>{t("invoiceModule.source.combined")}</p>
                </Banner>
              ) : null}
              {sourcesChanged ? (
                <Banner tone="warning">
                  <p>{t("invoiceModule.source.unsaved")}</p>
                </Banner>
              ) : null}
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        {/* ---------------- Columns ---------------- */}
        <Layout.AnnotatedSection
          title={t("invoiceModule.columns.title")}
          description={t("invoiceModule.columns.description")}
        >
          <Card>
            <BlockStack gap="300">
              {columns.map((c, i) => {
                const isMf = c.source.startsWith("mf:") || c.source === "mf:";
                const mf = parseMetafieldSource(c.source);
                return (
                  <Box
                    key={c.id}
                    padding="300"
                    background="bg-surface-secondary"
                    borderRadius="200"
                  >
                    <BlockStack gap="200">
                      <InlineStack gap="200" blockAlign="end" wrap={false}>
                        <div style={{ flex: 1 }}>
                          <TextField
                            label={t("invoiceModule.columns.heading")}
                            value={c.label}
                            maxLength={INVOICE_LIMITS.label}
                            onChange={(v) => setColumn(i, { label: v })}
                            autoComplete="off"
                            disabled={locked}
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <Select
                            label={t("invoiceModule.columns.shows")}
                            options={sourceOptions}
                            value={isMf ? "mf" : c.source}
                            onChange={(v) =>
                              setColumn(i, { source: v === "mf" ? "mf:" : v })
                            }
                            disabled={locked}
                          />
                        </div>
                        <InlineStack gap="050" wrap={false}>
                          <Button
                            icon={ArrowUpIcon}
                            variant="tertiary"
                            disabled={locked || i === 0}
                            accessibilityLabel={t("invoiceModule.moveUp")}
                            onClick={() => moveColumn(i, -1)}
                          />
                          <Button
                            icon={ArrowDownIcon}
                            variant="tertiary"
                            disabled={locked || i === columns.length - 1}
                            accessibilityLabel={t("invoiceModule.moveDown")}
                            onClick={() => moveColumn(i, 1)}
                          />
                          <Button
                            icon={DeleteIcon}
                            variant="tertiary"
                            tone="critical"
                            disabled={locked}
                            accessibilityLabel={t("invoiceModule.remove")}
                            onClick={() =>
                              setColumns((cs) =>
                                cs.filter((_, idx) => idx !== i),
                              )
                            }
                          />
                        </InlineStack>
                      </InlineStack>
                      {isMf ? (
                        <TextField
                          label={t("invoiceModule.columns.metafieldKey")}
                          helpText={t("invoiceModule.columns.metafieldHelp")}
                          placeholder="custom.cost_center"
                          value={c.source.slice(3)}
                          onChange={(v) =>
                            setColumn(i, { source: `mf:${v.trim()}` })
                          }
                          error={
                            c.source.length > 3 && !mf
                              ? t("invoiceModule.columns.metafieldInvalid")
                              : undefined
                          }
                          autoComplete="off"
                          monospaced
                          disabled={locked}
                        />
                      ) : null}
                    </BlockStack>
                  </Box>
                );
              })}
              <InlineStack align="space-between" blockAlign="center">
                <Button
                  icon={PlusIcon}
                  disabled={locked || columns.length >= INVOICE_LIMITS.columns}
                  onClick={() =>
                    setColumns((cs) => [
                      ...cs,
                      {
                        id: newId(),
                        source: "order",
                        label: t("invoiceModule.sources.order"),
                      },
                    ])
                  }
                >
                  {t("invoiceModule.columns.add")}
                </Button>
                <Text as="span" tone="subdued" variant="bodySm">
                  {t("invoiceModule.columns.limit", {
                    max: INVOICE_LIMITS.columns,
                  })}
                </Text>
              </InlineStack>
              <Text as="p" tone="subdued" variant="bodySm">
                {t("invoiceModule.columns.howToShow")}
              </Text>
              {external && columns.some((c) => c.source.startsWith("mf:")) ? (
                <Banner tone="warning">
                  <p>{t("invoiceModule.columns.externalMf")}</p>
                </Banner>
              ) : null}
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        {/* ---------------- Custom fields ---------------- */}
        <Layout.AnnotatedSection
          title={t("invoiceModule.fields.title")}
          description={t("invoiceModule.fields.description")}
        >
          <Card>
            <BlockStack gap="300">
              {!fields.length ? (
                <Text as="p" tone="subdued">
                  {t("invoiceModule.fields.empty")}
                </Text>
              ) : null}
              {fields.map((f, i) => (
                <Box
                  key={i}
                  padding="300"
                  background="bg-surface-secondary"
                  borderRadius="200"
                >
                  <BlockStack gap="200">
                    <InlineStack gap="200" blockAlign="end" wrap={false}>
                      <div style={{ flex: 1 }}>
                        <TextField
                          label={t("invoiceModule.fields.label")}
                          value={f.label}
                          maxLength={INVOICE_LIMITS.label}
                          onChange={(v) => setField(i, { label: v })}
                          autoComplete="off"
                          disabled={locked}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <TextField
                          label={t("invoiceModule.fields.key")}
                          value={f.key}
                          onChange={(v) =>
                            setField(i, {
                              key: v
                                .toLowerCase()
                                .replace(/[^a-z0-9_]/g, "_")
                                .slice(0, 40),
                            })
                          }
                          error={
                            f.key && !/^[a-z][a-z0-9_]*$/.test(f.key)
                              ? t("invoiceModule.fields.keyInvalid")
                              : undefined
                          }
                          autoComplete="off"
                          monospaced
                          disabled={locked}
                        />
                      </div>
                      <Button
                        icon={DeleteIcon}
                        variant="tertiary"
                        tone="critical"
                        disabled={locked}
                        accessibilityLabel={t("invoiceModule.remove")}
                        onClick={() =>
                          setFields((fs) => fs.filter((_, idx) => idx !== i))
                        }
                      />
                    </InlineStack>
                    <InlineStack gap="200" wrap={false}>
                      <div style={{ flex: 1 }}>
                        <Select
                          label={t("invoiceModule.fields.type")}
                          options={FIELD_TYPES.map((ft) => ({
                            label: t(`invoiceModule.fields.types.${ft}`),
                            value: ft,
                          }))}
                          value={f.type}
                          onChange={(v) =>
                            setField(i, { type: v as InvoiceField["type"] })
                          }
                          disabled={locked}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <TextField
                          label={t("invoiceModule.fields.maxLength")}
                          type="number"
                          min={1}
                          max={INVOICE_LIMITS.maxLength}
                          value={String(f.maxLength)}
                          onChange={(v) =>
                            setField(i, {
                              maxLength: Math.max(
                                1,
                                Math.min(
                                  INVOICE_LIMITS.maxLength,
                                  Number(v) || 1,
                                ),
                              ),
                            })
                          }
                          autoComplete="off"
                          disabled={locked}
                        />
                      </div>
                    </InlineStack>
                  </BlockStack>
                </Box>
              ))}
              <InlineStack align="space-between" blockAlign="center">
                <Button
                  icon={PlusIcon}
                  disabled={locked || fields.length >= INVOICE_LIMITS.fields}
                  onClick={() =>
                    setFields((fs) => [
                      ...fs,
                      {
                        key: `field_${fs.length + 1}`,
                        label: t("invoiceModule.fields.newField"),
                        type: "text",
                        maxLength: 100,
                      },
                    ])
                  }
                >
                  {t("invoiceModule.fields.add")}
                </Button>
                <Text as="span" tone="subdued" variant="bodySm">
                  {t("invoiceModule.fields.limit", {
                    max: INVOICE_LIMITS.fields,
                    chars: INVOICE_LIMITS.maxLength,
                  })}
                </Text>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        {/* ---------------- API ---------------- */}
        <Layout.AnnotatedSection
          title={t("invoiceModule.api.title")}
          description={t("invoiceModule.api.description")}
        >
          <Card>
            <BlockStack gap="300">
              {newKey ? (
                <Banner tone="warning" title={t("invoiceModule.api.copyNow")}>
                  <BlockStack gap="200">
                    <TextField
                      label={t("invoiceModule.api.key")}
                      labelHidden
                      value={newKey}
                      readOnly
                      autoComplete="off"
                      monospaced
                    />
                    <InlineStack>
                      <Button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(newKey);
                            shopify.toast.show(t("invoiceModule.api.copied"));
                          } catch {
                            /* select it manually */
                          }
                        }}
                      >
                        {t("invoiceModule.api.copy")}
                      </Button>
                    </InlineStack>
                  </BlockStack>
                </Banner>
              ) : (
                <Text as="p">
                  {data.hasKey || keyF.data
                    ? t("invoiceModule.api.hasKey", {
                        hint: data.apiKeyHint ?? "",
                      })
                    : t("invoiceModule.api.noKey")}
                </Text>
              )}
              <InlineStack>
                <Button
                  disabled={locked}
                  loading={keyF.state !== "idle"}
                  onClick={() => {
                    if (
                      !data.hasKey ||
                      window.confirm(t("invoiceModule.api.rotateConfirm"))
                    )
                      post(keyF, { intent: "key" });
                  }}
                >
                  {data.hasKey
                    ? t("invoiceModule.api.rotate")
                    : t("invoiceModule.api.create")}
                </Button>
              </InlineStack>
              {external ? (
                <Text as="p" variant="bodySm" tone="subdued">
                  {t("invoiceModule.api.externalNote")}
                </Text>
              ) : null}
              {external ? null : (
                <>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {t("invoiceModule.api.howTo")}
                  </Text>
                  <Box
                    background="bg-surface-secondary"
                    padding="300"
                    borderRadius="200"
                  >
                    <pre
                      style={{
                        margin: 0,
                        whiteSpace: "pre-wrap",
                        fontSize: 12,
                        lineHeight: 1.6,
                      }}
                    >
                      {`curl -X POST ${data.apiUrl} \\
  -H "Authorization: Bearer acik_..." \\
  -H "X-Shop-Domain: ${data.shop}" \\
  -H "Content-Type: application/json" \\
  -d '{"order": "#1001", "fields": {${(docSafeFields(fields).length
    ? docSafeFields(fields)
    : [{ key: "delivery_ref" } as InvoiceField]
  )
    .slice(0, 2)
    .map((f) => `"${f.key}": "..."`)
    .join(", ")}}}'`}
                    </pre>
                  </Box>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {t("invoiceModule.api.rules", {
                      bytes: INVOICE_LIMITS.payloadBytes,
                      perMinute: API_LIMITS.requestsPerMinute,
                    })}
                  </Text>
                </>
              )}
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        {/* ---------------- Orders API (options 2 and 3) ---------------- */}
        {external ? (
          <Layout.AnnotatedSection
            title={t("invoiceModule.orders.title")}
            description={t(
              `invoiceModule.orders.description.${
                orderSources.includes("external") &&
                orderSources.includes("external_products")
                  ? "mixed"
                  : orderSources.includes("external")
                    ? "external"
                    : "external_products"
              }`,
            )}
          >
            <Card>
              <Fold
                id="orders-api-guide"
                open={openOrders}
                onToggle={() => setOpenOrders((o) => !o)}
                summary={
                  <Text as="p" tone="subdued">
                    {t("invoiceModule.fold.ordersSummary")}
                  </Text>
                }
                t={t}
              >
                <OrdersApiGuide
                  sources={orderSources}
                  apiBase={data.appUrl}
                  shop={data.shop}
                  fields={fields}
                  usedToday={data.usedToday}
                  stored={data.stored}
                  hasKey={data.hasKey || Boolean(newKey)}
                  t={t}
                  copy={copyText}
                />
              </Fold>
            </Card>
          </Layout.AnnotatedSection>
        ) : null}

        {/* ---------------- Custom invoice design ---------------- */}
        <Layout.AnnotatedSection
          title={t("invoiceModule.design.title")}
          description={t("invoiceModule.design.description")}
        >
          <Card>
            <Fold
              id="invoice-design"
              open={openDesign}
              onToggle={() => setOpenDesign((o) => !o)}
              summary={
                <InlineStack gap="200" blockAlign="center">
                  {templateEnabled ? (
                    <Badge tone="success">
                      {t("invoiceModule.fold.designOn")}
                    </Badge>
                  ) : (
                    <Badge>{t("invoiceModule.fold.designOff")}</Badge>
                  )}
                  <Text as="p" tone="subdued">
                    {t("invoiceModule.fold.designSummary")}
                  </Text>
                </InlineStack>
              }
              t={t}
            >
              <BlockStack gap="300">
                <Checkbox
                  label={t("invoiceModule.design.enable")}
                  helpText={t("invoiceModule.design.enableHelp")}
                  checked={templateEnabled}
                  onChange={setTemplateEnabled}
                  disabled={locked || !template.trim()}
                />
                {templateError ? (
                  <Banner
                    tone="critical"
                    title={t("invoiceModule.design.error")}
                  >
                    <p style={{ fontFamily: "monospace" }}>{templateError}</p>
                  </Banner>
                ) : null}
                <TextField
                  label={t("invoiceModule.design.code")}
                  value={template}
                  onChange={(v) => {
                    setTemplate(v);
                    setTemplateError(null);
                  }}
                  multiline={16}
                  monospaced
                  autoComplete="off"
                  maxLength={INVOICE_LIMITS.template}
                  showCharacterCount
                  placeholder={t("invoiceModule.design.placeholder")}
                  disabled={locked}
                />
                <InlineStack gap="200">
                  <Button
                    disabled={locked}
                    onClick={() => {
                      if (
                        !template.trim() ||
                        window.confirm(t("invoiceModule.design.starterConfirm"))
                      )
                        setTemplate(data.starter);
                    }}
                  >
                    {t("invoiceModule.design.useStarter")}
                  </Button>
                </InlineStack>
                <InlineStack gap="200" blockAlign="end">
                  <Box minWidth="220px">
                    <TextField
                      label={t("invoiceModule.design.previewOrder")}
                      placeholder="#1001"
                      helpText={t("invoiceModule.design.previewOrderHelp")}
                      value={previewOrder}
                      onChange={setPreviewOrder}
                      autoComplete="off"
                      disabled={locked}
                    />
                  </Box>
                  <Button
                    variant="primary"
                    disabled={locked || !template.trim()}
                    loading={preview.state !== "idle"}
                    onClick={() =>
                      post(preview, {
                        intent: "preview",
                        template,
                        fields,
                        order: previewOrder,
                      })
                    }
                  >
                    {t("invoiceModule.design.preview")}
                  </Button>
                </InlineStack>
                {previewData && !previewData.ok ? (
                  <Banner tone="critical">
                    <p>
                      {previewData.error === "orderNotFound"
                        ? t("invoiceModule.design.orderNotFound")
                        : previewData.error}
                    </p>
                  </Banner>
                ) : null}
                {previewData && previewData.ok && "html" in previewData ? (
                  <iframe
                    title={t("invoiceModule.design.preview")}
                    sandbox=""
                    srcDoc={previewData.html}
                    style={{
                      width: "100%",
                      height: 640,
                      border: "1px solid var(--p-color-border)",
                      borderRadius: 8,
                      background: "#fff",
                    }}
                  />
                ) : null}
                <details>
                  <summary style={{ cursor: "pointer" }}>
                    <Text as="span" fontWeight="semibold">
                      {t("invoiceModule.design.reference")}
                    </Text>
                  </summary>
                  <Box paddingBlockStart="200">
                    <BlockStack gap="200">
                      <Text as="p" variant="bodySm">
                        {t("invoiceModule.design.referenceIntro")}
                      </Text>
                      <Box
                        background="bg-surface-secondary"
                        padding="300"
                        borderRadius="200"
                      >
                        <pre
                          style={{
                            margin: 0,
                            whiteSpace: "pre-wrap",
                            fontSize: 12,
                            lineHeight: 1.6,
                          }}
                        >{`shop.name, shop.email, shop.address.address1 / city / zip / country
order.name, order.po_number, order.processed_at, order.email, order.note
order.customer.name, order.financial_status, order.currency
order.billing_address.* / order.shipping_address.*  (name, company, address1, address2, city, province, zip, country)
order.line_items  →  item.title, item.variant_title, item.sku, item.quantity, item.price, item.line_price
order.subtotal_price, order.total_discounts, order.shipping_price, order.total_tax, order.total_price
order.tax_lines  →  tax.title, tax.rate, tax.price
invoice.fields.<key>, invoice.field_labels.<key>

Money is in cents, like Shopify:  {{ order.total_price | money }}  ·  | money_with_currency  ·  | money_without_currency
Dates:  {{ order.processed_at | date: "%d/%m/%Y" }}
Loops:  {% for item in order.line_items %} … {% endfor %}`}</pre>
                      </Box>
                      <Text as="p" variant="bodySm" tone="subdued">
                        {t("invoiceModule.design.rules")}
                      </Text>
                    </BlockStack>
                  </Box>
                </details>
              </BlockStack>
            </Fold>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.Section>
          <InlineStack align="end">
            <Button
              variant="primary"
              disabled={locked || !dirty}
              loading={save.state !== "idle"}
              onClick={doSave}
            >
              {t("common.save")}
            </Button>
          </InlineStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

/** A card section that starts folded: a one-line summary with a Show / Hide button */
function Fold({
  id,
  open,
  onToggle,
  summary,
  children,
  t,
}: {
  id: string;
  open: boolean;
  onToggle: () => void;
  summary: React.ReactNode;
  children: React.ReactNode;
  t: (key: string) => string;
}) {
  return (
    <BlockStack gap={open ? "400" : "0"}>
      <InlineStack
        align="space-between"
        blockAlign="center"
        gap="200"
        wrap={false}
      >
        <Box>{summary}</Box>
        <Button
          variant="plain"
          disclosure={open ? "up" : "down"}
          onClick={onToggle}
          ariaExpanded={open}
          ariaControls={id}
        >
          {open ? t("invoiceModule.fold.hide") : t("invoiceModule.fold.show")}
        </Button>
      </InlineStack>
      <Collapsible
        open={open}
        id={id}
        transition={{ duration: "200ms", timingFunction: "ease-in-out" }}
      >
        {children}
      </Collapsible>
    </BlockStack>
  );
}
