import { useState } from "react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  Button,
  ButtonGroup,
  InlineStack,
  ProgressBar,
  Text,
} from "@shopify/polaris";
import {
  API_LIMITS,
  acceptedTypes,
  sampleOrderPayload,
  type OrderSource,
  type OrderType,
} from "../lib/external-orders";
import { docSafeFields, type InvoiceField } from "../lib/invoice-module";

type T = (key: string, vars?: Record<string, string | number>) => string;

/** Each documented field: name, whether it's required, and the text key that explains it */
type Row = { name: string; req: "yes" | "either" | "no"; desc: string };

const ORDER_ROWS: Row[] = [
  { name: "id", req: "yes", desc: "id" },
  { name: "customer.email", req: "either", desc: "customerEmail" },
  { name: "customer.id", req: "either", desc: "customerId" },
  { name: "line_items", req: "yes", desc: "lineItems" },
  { name: "name", req: "no", desc: "name" },
  { name: "po_number", req: "no", desc: "poNumber" },
  { name: "date", req: "no", desc: "date" },
  { name: "currency", req: "no", desc: "currency" },
  { name: "financial_status", req: "no", desc: "financialStatus" },
  { name: "fulfillment_status", req: "no", desc: "fulfillmentStatus" },
  { name: "customer.name / company", req: "no", desc: "customerName" },
  { name: "shipping / discount", req: "no", desc: "shipping" },
  { name: "tax_lines / tax", req: "no", desc: "tax" },
  { name: "total / balance_due", req: "no", desc: "total" },
  { name: "billing_address / shipping_address", req: "no", desc: "addresses" },
  { name: "note", req: "no", desc: "note" },
  { name: "fields", req: "no", desc: "fields" },
];

const LINE_ROWS: Record<OrderType, Row[]> = {
  "shopify-products": [
    { name: "variant_id", req: "either", desc: "variantId" },
    { name: "sku", req: "either", desc: "skuLookup" },
    { name: "product_id", req: "either", desc: "productId" },
    { name: "variant_title", req: "no", desc: "variantPick" },
    { name: "quantity", req: "yes", desc: "quantity" },
    { name: "price", req: "no", desc: "priceShopify" },
    { name: "discount", req: "no", desc: "lineDiscount" },
    { name: "title", req: "no", desc: "titleShopify" },
  ],
  "custom-products": [
    { name: "title", req: "yes", desc: "title" },
    { name: "quantity", req: "yes", desc: "quantity" },
    { name: "price", req: "yes", desc: "price" },
    { name: "variant_title", req: "no", desc: "variantTitle" },
    { name: "sku", req: "no", desc: "sku" },
    { name: "discount", req: "no", desc: "lineDiscount" },
  ],
};

function FieldTable({ rows, t }: { rows: Row[]; t: T }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table
        style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
      >
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.name}
              style={{ borderTop: "1px solid var(--p-color-border-secondary)" }}
            >
              <td
                style={{
                  padding: "8px 8px 8px 0",
                  whiteSpace: "nowrap",
                  verticalAlign: "top",
                }}
              >
                <code style={{ fontWeight: r.req === "no" ? 400 : 650 }}>
                  {r.name}
                </code>
              </td>
              <td
                style={{
                  padding: 8,
                  whiteSpace: "nowrap",
                  verticalAlign: "top",
                }}
              >
                {r.req === "yes" ? (
                  <Badge tone="critical">
                    {t("invoiceModule.orders.required")}
                  </Badge>
                ) : r.req === "either" ? (
                  <Badge tone="warning">
                    {t("invoiceModule.orders.oneOf")}
                  </Badge>
                ) : (
                  <Badge>{t("invoiceModule.orders.optional")}</Badge>
                )}
              </td>
              <td style={{ padding: "8px 0 8px 8px", verticalAlign: "top" }}>
                {t(`invoiceModule.orders.f.${r.desc}`, {
                  bytes: API_LIMITS.requestBytes.toLocaleString(),
                  perRequest: API_LIMITS.ordersPerRequest,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <Box background="bg-surface-secondary" padding="300" borderRadius="200">
      <pre
        style={{
          margin: 0,
          whiteSpace: "pre",
          overflowX: "auto",
          maxHeight: 420,
          fontSize: 12,
          lineHeight: 1.6,
        }}
      >
        {children}
      </pre>
    </Box>
  );
}

export function OrdersApiGuide({
  sources,
  apiBase,
  shop,
  fields,
  usedToday,
  stored,
  hasKey,
  t,
  copy,
}: {
  sources: OrderSource[];
  apiBase: string;
  shop: string;
  fields: InvoiceField[];
  usedToday: number;
  stored: number;
  hasKey: boolean;
  t: T;
  copy: (text: string) => void;
}) {
  const types: OrderType[] = acceptedTypes(sources);
  const [type, setType] = useState<OrderType>(types[0] ?? "custom-products");
  const active = types.includes(type) ? type : types[0];
  const sample = sampleOrderPayload(active);
  const shown = docSafeFields(fields);
  if (shown.length)
    sample.fields = Object.fromEntries(
      shown
        .slice(0, 2)
        .map((f) => [
          f.key,
          f.type === "number" || f.type === "money" ? 100 : "...",
        ]),
    );
  const json = JSON.stringify(sample, null, 2);
  const url = `${apiBase}/api/v1/orders`;
  const curl = `curl -X POST ${url} \\
  -H "Authorization: Bearer acik_..." \\
  -H "X-Shop-Domain: ${shop}" \\
  -H "X-Order-Type: ${active}" \\
  -H "Content-Type: application/json" \\
  -d @order.json`;

  return (
    <BlockStack gap="400">
      {!hasKey ? (
        <Banner tone="warning">
          <p>{t("invoiceModule.orders.needKey")}</p>
        </Banner>
      ) : null}

      <Banner tone="info" title={t("invoiceModule.orders.importantTitle")}>
        <BlockStack gap="100">
          <p>
            <strong>{t("invoiceModule.orders.important1Title")}</strong>{" "}
            {t("invoiceModule.orders.important1")}
          </p>
          <p>
            <strong>{t("invoiceModule.orders.important2Title")}</strong>{" "}
            {t("invoiceModule.orders.important2")}
          </p>
          <p>
            <strong>{t("invoiceModule.orders.important3Title")}</strong>{" "}
            {t("invoiceModule.orders.important3")}
          </p>
        </BlockStack>
      </Banner>

      {/* Endpoint + headers */}
      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          {t("invoiceModule.orders.endpointTitle")}
        </Text>
        <Code>{`POST   ${url}            ${t("invoiceModule.orders.post")}
GET    ${url}?id=ERP-10045   ${t("invoiceModule.orders.get")}
DELETE ${url}?id=ERP-10045   ${t("invoiceModule.orders.delete")}`}</Code>
        <FieldTable
          t={t}
          rows={[
            { name: "Authorization: Bearer acik_…", req: "yes", desc: "hAuth" },
            { name: `X-Shop-Domain: ${shop}`, req: "yes", desc: "hShop" },
            {
              name: `X-Order-Type: ${types.join(" | ")}`,
              req: "yes",
              desc:
                types.length > 1
                  ? "hTypeBoth"
                  : types[0] === "custom-products"
                    ? "hTypeCustom"
                    : "hTypeProducts",
            },
            {
              name: "Content-Type: application/json",
              req: "yes",
              desc: "hJson",
            },
          ]}
        />
      </BlockStack>

      {types.length > 1 ? (
        <BlockStack gap="200">
          <Text as="p">{t("invoiceModule.orders.chooseType")}</Text>
          <ButtonGroup variant="segmented">
            {types.map((ty) => (
              <Button
                key={ty}
                pressed={active === ty}
                onClick={() => setType(ty)}
              >
                {t(`invoiceModule.orders.type.${ty}`)}
              </Button>
            ))}
          </ButtonGroup>
        </BlockStack>
      ) : null}

      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          {t("invoiceModule.orders.orderFields")}
        </Text>
        <FieldTable rows={ORDER_ROWS} t={t} />
      </BlockStack>

      <BlockStack gap="200">
        <InlineStack gap="200" blockAlign="center">
          <Text as="h3" variant="headingSm">
            {t("invoiceModule.orders.lineFields")}
          </Text>
          <Badge tone="info">{`X-Order-Type: ${active}`}</Badge>
        </InlineStack>
        <Text as="p" tone="subdued">
          {t(`invoiceModule.orders.lineIntro.${active}`)}
        </Text>
        <FieldTable rows={LINE_ROWS[active]} t={t} />
      </BlockStack>

      <BlockStack gap="200">
        <InlineStack align="space-between" blockAlign="center">
          <Text as="h3" variant="headingSm">
            {t("invoiceModule.orders.sampleTitle")}
          </Text>
          <Button size="slim" onClick={() => copy(json)}>
            {t("invoiceModule.orders.copy")}
          </Button>
        </InlineStack>
        <Code>{json}</Code>
        <InlineStack align="space-between" blockAlign="center">
          <Text as="p" tone="subdued" variant="bodySm">
            {t("invoiceModule.orders.curlIntro")}
          </Text>
          <Button size="slim" onClick={() => copy(curl)}>
            {t("invoiceModule.orders.copy")}
          </Button>
        </InlineStack>
        <Code>{curl}</Code>
        <Text as="p" tone="subdued" variant="bodySm">
          {t("invoiceModule.orders.batch", {
            max: API_LIMITS.ordersPerRequest,
          })}
        </Text>
      </BlockStack>

      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          {t("invoiceModule.orders.answersTitle")}
        </Text>
        <FieldTable
          t={t}
          rows={[
            { name: "200", req: "no", desc: "r200" },
            { name: "207", req: "no", desc: "r207" },
            { name: "400 / 415", req: "no", desc: "r400" },
            { name: "401 / 403", req: "no", desc: "r401" },
            { name: "404", req: "no", desc: "r404" },
            { name: "409", req: "no", desc: "r409" },
            { name: "413", req: "no", desc: "r413" },
            { name: "422", req: "no", desc: "r422" },
            { name: "429", req: "no", desc: "r429" },
            { name: "502 / 503", req: "no", desc: "r503" },
          ]}
        />
      </BlockStack>

      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          {t("invoiceModule.orders.errorsTitle")}
        </Text>
        <Text as="p">{t("invoiceModule.orders.errorsIntro")}</Text>
        <Code>
          {JSON.stringify(
            {
              error: "The order was not saved. Fix these fields:",
              code: "validation_failed",
              request_id: "req_7Hq2c9LxP0aZ",
              fields: ["line_items[0].price: required"],
            },
            null,
            2,
          )}
        </Code>
        <Banner tone="success">
          <p>{t("invoiceModule.orders.retry")}</p>
        </Banner>
      </BlockStack>

      <BlockStack gap="200">
        <Text as="h3" variant="headingSm">
          {t("invoiceModule.orders.limitsTitle")}
        </Text>
        <Box background="bg-surface-secondary" padding="300" borderRadius="200">
          <BlockStack gap="300">
            <BlockStack gap="100">
              <InlineStack align="space-between">
                <Text as="span">{t("invoiceModule.orders.usedToday")}</Text>
                <Text as="span" fontWeight="semibold">
                  {`${usedToday.toLocaleString()} / ${API_LIMITS.ordersPerDay.toLocaleString()}`}
                </Text>
              </InlineStack>
              <ProgressBar
                progress={Math.min(
                  100,
                  (usedToday / API_LIMITS.ordersPerDay) * 100,
                )}
                size="small"
                tone={
                  usedToday > API_LIMITS.ordersPerDay * 0.9
                    ? "critical"
                    : "primary"
                }
              />
            </BlockStack>
            <BlockStack gap="100">
              <InlineStack align="space-between">
                <Text as="span">{t("invoiceModule.orders.stored")}</Text>
                <Text as="span" fontWeight="semibold">
                  {`${stored.toLocaleString()} / ${API_LIMITS.storedOrders.toLocaleString()}`}
                </Text>
              </InlineStack>
              <ProgressBar
                progress={Math.min(
                  100,
                  (stored / API_LIMITS.storedOrders) * 100,
                )}
                size="small"
                tone={
                  stored > API_LIMITS.storedOrders * 0.9
                    ? "critical"
                    : "primary"
                }
              />
            </BlockStack>
          </BlockStack>
        </Box>
        <Text as="p" variant="bodySm">
          {t("invoiceModule.orders.limits", {
            perMinute: API_LIMITS.requestsPerMinute,
            perDay: API_LIMITS.ordersPerDay.toLocaleString(),
            perRequest: API_LIMITS.ordersPerRequest,
            lines: API_LIMITS.linesPerOrder,
            stored: API_LIMITS.storedOrders.toLocaleString(),
          })}
        </Text>
      </BlockStack>
    </BlockStack>
  );
}
