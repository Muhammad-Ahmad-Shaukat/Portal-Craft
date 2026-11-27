import { useEffect, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, Banner, BlockStack, Box, Card, Checkbox, InlineStack, Layout, Page, Select, Text, TextField } from "@shopify/polaris";
import { SaveBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { hasPlan, type PlanId } from "../lib/plans";

const WINDOWS = [
  { label: "5 minutes", value: "5" },
  { label: "15 minutes", value: "15" },
  { label: "30 minutes", value: "30" },
  { label: "1 hour", value: "60" },
  { label: "2 hours", value: "120" },
  { label: "6 hours", value: "360" },
  { label: "12 hours", value: "720" },
  { label: "24 hours", value: "1440" },
  { label: "Custom…", value: "custom" },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const s = await getShop(session.shop);
  return json({
    plan: s.plan as PlanId,
    settings: {
      orderEditWindowMinutes: s.orderEditWindowMinutes,
      allowCancel: s.allowCancel,
      allowAddressEdit: s.allowAddressEdit,
      restockOnCancel: s.restockOnCancel,
      refundOnCancel: s.refundOnCancel,
    },
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const b = await request.json();
  await prisma.shop.update({
    where: { shop: session.shop },
    data: {
      orderEditWindowMinutes: Math.max(1, Math.min(10080, Math.round(Number(b.orderEditWindowMinutes) || 15))),
      allowCancel: Boolean(b.allowCancel),
      allowAddressEdit: Boolean(b.allowAddressEdit),
      restockOnCancel: Boolean(b.restockOnCancel),
      refundOnCancel: Boolean(b.refundOnCancel),
    },
  });
  return json({ ok: true });
};

export default function Settings() {
  const { settings, plan } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ ok?: boolean }>();
  const shopify = useAppBridge();
  const [draft, setDraft] = useState(settings);
  const [saved, setSaved] = useState(settings);
  const preset = WINDOWS.some((w) => w.value === String(draft.orderEditWindowMinutes));
  const [custom, setCustom] = useState(!preset);
  // The custom minutes box keeps its own text so it can be emptied while typing
  const [minutesText, setMinutesText] = useState(String(settings.orderEditWindowMinutes));
  const minutesValid = !custom || (/^d+$/.test(minutesText) && Number(minutesText) >= 1 && Number(minutesText) <= 10080);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const locked = !hasPlan(plan, "advanced");
  const submitted = useRef<typeof settings | null>(null);
  const handled = useRef<unknown>(null);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data?.ok || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (submitted.current) setSaved(submitted.current); // only what was actually sent
    shopify.toast.show("Settings saved");
  }, [fetcher.state, fetcher.data, shopify]);

  const save = () => {
    if (!minutesValid) return;
    submitted.current = draft;
    fetcher.submit(JSON.stringify(draft) as any, { method: "post", encType: "application/json" });
  };
  const discard = () => {
    setDraft(saved);
    setMinutesText(String(saved.orderEditWindowMinutes));
    setCustom(!WINDOWS.some((w) => w.value === String(saved.orderEditWindowMinutes)));
  };
  const set = (k: keyof typeof draft) => (v: any) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <Page
      title="Settings"
      primaryAction={{ content: "Save", onAction: save, disabled: !dirty || !minutesValid, loading: fetcher.state !== "idle" }}
    >
      <SaveBar id="settings-save-bar" open={dirty}>
        <button variant="primary" onClick={save} disabled={!minutesValid}></button>
        <button onClick={discard}></button>
      </SaveBar>
      <Layout>
        <Layout.AnnotatedSection
          title="Edit or cancel orders"
          description="Give customers a short window after ordering to fix mistakes themselves — fewer support emails for you."
        >
          <Card>
            <BlockStack gap="400">
              {locked ? (
                <Banner tone="info" action={{ content: "See plans", url: "/app/plans" }}>
                  <p>Self-service order changes are part of the Advance and Pro plans.</p>
                </Banner>
              ) : null}
              <InlineStack gap="300" blockAlign="end">
                <Box minWidth="220px">
                  <Select
                    label="How long can customers make changes?"
                    options={WINDOWS}
                    disabled={locked}
                    value={custom ? "custom" : String(draft.orderEditWindowMinutes)}
                    onChange={(v) => {
                      if (v === "custom") {
                        setMinutesText(String(draft.orderEditWindowMinutes));
                        return setCustom(true);
                      }
                      setCustom(false);
                      setMinutesText(v);
                      set("orderEditWindowMinutes")(Number(v));
                    }}
                  />
                </Box>
                {custom ? (
                  <Box maxWidth="160px">
                    <TextField
                      label="Minutes"
                      type="number"
                      min={1}
                      max={10080}
                      value={minutesText}
                      onChange={(v) => {
                        setMinutesText(v);
                        if (/^d+$/.test(v) && Number(v) >= 1) set("orderEditWindowMinutes")(Math.min(10080, Number(v)));
                      }}
                      error={minutesValid ? undefined : "Enter a number from 1 to 10080 (7 days)"}
                      autoComplete="off"
                      disabled={locked}
                    />
                  </Box>
                ) : null}
              </InlineStack>
              <Text as="p" tone="subdued">
                Counted from when the order is placed. Once an order is shipped it can't be changed, even inside the window.
              </Text>
              <Checkbox
                label="Customers can cancel their order"
                checked={draft.allowCancel}
                onChange={set("allowCancel")}
                disabled={locked}
              />
              <Box paddingInlineStart="600">
                <BlockStack gap="200">
                  <Checkbox
                    label="Refund the payment automatically"
                    checked={draft.refundOnCancel}
                    onChange={set("refundOnCancel")}
                    disabled={locked || !draft.allowCancel}
                    helpText="Uncheck to refund manually yourself."
                  />
                  <Checkbox
                    label="Put the items back in stock"
                    checked={draft.restockOnCancel}
                    onChange={set("restockOnCancel")}
                    disabled={locked || !draft.allowCancel}
                  />
                </BlockStack>
              </Box>
              <Checkbox
                label="Customers can change the delivery address"
                helpText="Street, city, postcode and phone. Country stays the same so shipping costs don't change."
                checked={draft.allowAddressEdit}
                onChange={set("allowAddressEdit")}
                disabled={locked}
              />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Look and feel"
          description="Your account pages automatically use your store's fonts and colours from the checkout & accounts editor."
        >
          <Card>
            <BlockStack gap="200">
              <InlineStack gap="200">
                <Badge tone="success">Automatic</Badge>
              </InlineStack>
              <Text as="p">
                To change colours or fonts, open Settings › Checkout › Customize in your Shopify admin and edit the branding. Your
                account pages will match.
              </Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}
