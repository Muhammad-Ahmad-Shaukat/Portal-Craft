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
import { useT } from "../i18n/react";
import { LanguagePicker } from "../components/LanguagePicker";

/** Order edit window choices; labelKey is under settings.windows */
const WINDOWS = [
  { labelKey: "m5", value: "5" },
  { labelKey: "m15", value: "15" },
  { labelKey: "m30", value: "30" },
  { labelKey: "h1", value: "60" },
  { labelKey: "h2", value: "120" },
  { labelKey: "h6", value: "360" },
  { labelKey: "h12", value: "720" },
  { labelKey: "h24", value: "1440" },
  { labelKey: "custom", value: "custom" },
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
  const { t } = useT();
  const fetcher = useFetcher<{ ok?: boolean }>();
  const shopify = useAppBridge();
  const [draft, setDraft] = useState(settings);
  const [saved, setSaved] = useState(settings);
  const preset = WINDOWS.some((w) => w.value === String(draft.orderEditWindowMinutes));
  const [custom, setCustom] = useState(!preset);
  // The custom minutes box keeps its own text so it can be emptied while typing
  const [minutesText, setMinutesText] = useState(String(settings.orderEditWindowMinutes));
  const minutesValid = !custom || (/^\d+$/.test(minutesText) && Number(minutesText) >= 1 && Number(minutesText) <= 10080);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const locked = !hasPlan(plan, "advanced");
  const submitted = useRef<typeof settings | null>(null);
  const handled = useRef<unknown>(null);
  const windowOptions = WINDOWS.map((w) => ({ label: t(`settings.windows.${w.labelKey}`), value: w.value }));

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data?.ok || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    if (submitted.current) setSaved(submitted.current); // only what was actually sent
    shopify.toast.show(t("settings.saved"));
  }, [fetcher.state, fetcher.data, shopify, t]);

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
      title={t("settings.title")}
      primaryAction={{
        content: t("common.save"),
        onAction: save,
        disabled: !dirty || !minutesValid,
        loading: fetcher.state !== "idle",
      }}
    >
      <SaveBar id="settings-save-bar" open={dirty}>
        <button variant="primary" onClick={save} disabled={!minutesValid}></button>
        <button onClick={discard}></button>
      </SaveBar>
      <Layout>
        <Layout.AnnotatedSection title={t("common.language")} description={t("common.languageHelp")}>
          <Card>
            <LanguagePicker />
          </Card>
        </Layout.AnnotatedSection>
        <Layout.AnnotatedSection title={t("settings.orders.title")} description={t("settings.orders.description")}>
          <Card>
            <BlockStack gap="400">
              {locked ? (
                <Banner tone="info" action={{ content: t("common.seePlans"), url: "/app/plans" }}>
                  <p>{t("settings.orders.locked")}</p>
                </Banner>
              ) : null}
              <InlineStack gap="300" blockAlign="end">
                <Box minWidth="220px">
                  <Select
                    label={t("settings.orders.windowLabel")}
                    options={windowOptions}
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
                      label={t("settings.orders.minutes")}
                      type="number"
                      min={1}
                      max={10080}
                      value={minutesText}
                      onChange={(v) => {
                        setMinutesText(v);
                        if (/^\d+$/.test(v) && Number(v) >= 1) set("orderEditWindowMinutes")(Math.min(10080, Number(v)));
                      }}
                      error={minutesValid ? undefined : t("settings.orders.minutesError")}
                      autoComplete="off"
                      disabled={locked}
                    />
                  </Box>
                ) : null}
              </InlineStack>
              <Text as="p" tone="subdued">
                {t("settings.orders.windowHelp")}
              </Text>
              <Checkbox
                label={t("settings.orders.allowCancel")}
                checked={draft.allowCancel}
                onChange={set("allowCancel")}
                disabled={locked}
              />
              <Box paddingInlineStart="600">
                <BlockStack gap="200">
                  <Checkbox
                    label={t("settings.orders.refund")}
                    checked={draft.refundOnCancel}
                    onChange={set("refundOnCancel")}
                    disabled={locked || !draft.allowCancel}
                    helpText={t("settings.orders.refundHelp")}
                  />
                  <Checkbox
                    label={t("settings.orders.restock")}
                    checked={draft.restockOnCancel}
                    onChange={set("restockOnCancel")}
                    disabled={locked || !draft.allowCancel}
                  />
                </BlockStack>
              </Box>
              <Checkbox
                label={t("settings.orders.allowAddress")}
                helpText={t("settings.orders.allowAddressHelp")}
                checked={draft.allowAddressEdit}
                onChange={set("allowAddressEdit")}
                disabled={locked}
              />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("settings.look.title")} description={t("settings.look.description")}>
          <Card>
            <BlockStack gap="200">
              <InlineStack gap="200">
                <Badge tone="success">{t("settings.look.automatic")}</Badge>
              </InlineStack>
              <Text as="p">{t("settings.look.body")}</Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}
