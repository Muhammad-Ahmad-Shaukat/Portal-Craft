import { useState } from "react";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { Badge, BlockStack, Box, Button, ButtonGroup, Card, Divider, Icon, InlineGrid, InlineStack, Page, Text } from "@shopify/polaris";
import { CheckIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import { syncPlan } from "../models/shop.server";
import { PLAN_ORDER, PLANS, planRank, yearlySavingPercent, type PlanId } from "../lib/plans";
import { useT } from "../i18n/react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  // Always ask Shopify here: merchants land on this screen right after changing plan
  const plan = await syncPlan(admin, session.shop);
  const storeHandle = session.shop.replace(".myshopify.com", "");

  // Ask Shopify for the app's real handle (it can differ from the folder/app name).
  // SHOPIFY_APP_HANDLE is only a fallback if this lookup fails.
  let appHandle = process.env.SHOPIFY_APP_HANDLE || "";
  try {
    const res = await admin.graphql(`#graphql
      query AppHandle { currentAppInstallation { app { handle } } }`);
    const body: any = await res.json();
    appHandle = body?.data?.currentAppInstallation?.app?.handle || appHandle;
  } catch (e) {
    console.error("Could not read app handle", e);
  }
  return json({
    plan,
    // Shopify Managed Pricing hosts the plan picker and handles approval + billing
    pricingUrl: `https://admin.shopify.com/store/${storeHandle}/charges/${appHandle}/pricing_plans`,
  });
};

export default function Plans() {
  const { plan, pricingUrl } = useLoaderData<typeof loader>();
  const { t, tv } = useT();
  const [yearly, setYearly] = useState(false);
  const open = () => window.open(pricingUrl, "_top");

  return (
    <Page title={t("plans.title")} subtitle={t("plans.subtitle")}>
      <BlockStack gap="500">
        <InlineStack align="center">
          <ButtonGroup variant="segmented">
            <Button pressed={!yearly} onClick={() => setYearly(false)}>
              {t("plans.monthly")}
            </Button>
            <Button pressed={yearly} onClick={() => setYearly(true)}>
              {t("plans.yearly")}
            </Button>
          </ButtonGroup>
        </InlineStack>

        <InlineGrid columns={{ xs: 1, sm: 2, lg: 4 }} gap="400">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id];
            const current = id === plan;
            const higher = planRank(id) > planRank(plan);
            const popular = id === "advanced";
            const showYearly = yearly && p.yearlyPrice > 0;
            const saving = yearlySavingPercent(p);
            const features = tv<readonly string[] | undefined>(`plans.defs.${id}.features`) ?? [];
            return (
              <div
                key={id}
                style={{
                  borderRadius: 14,
                  outline: current
                    ? "2px solid var(--p-color-border-success)"
                    : popular
                      ? "2px solid var(--p-color-border-emphasis)"
                      : undefined,
                  height: "100%",
                }}
              >
                <Card>
                  <BlockStack gap="400">
                    <InlineStack align="space-between" blockAlign="center">
                      <Text as="h2" variant="headingLg">
                        {p.name}
                      </Text>
                      {current ? (
                        <Badge tone="success">{t("plans.yourPlan")}</Badge>
                      ) : popular ? (
                        <Badge tone="info">{t("plans.mostPopular")}</Badge>
                      ) : null}
                    </InlineStack>
                    <Text as="p" tone="subdued">
                      {t(`plans.defs.${id}.tagline`)}
                    </Text>
                    <BlockStack gap="100">
                      <InlineStack gap="100" blockAlign="end">
                        <Text as="span" variant="heading2xl">
                          {p.price === 0 ? t("plans.free") : `$${showYearly ? p.yearlyPrice : p.price}`}
                        </Text>
                        {p.price ? (
                          <Text as="span" tone="subdued">
                            {showYearly ? t("plans.perYear") : t("plans.perMonth")}
                          </Text>
                        ) : null}
                      </InlineStack>
                      <InlineStack gap="200">
                        {showYearly && saving ? <Badge tone="success">{t("plans.save", { percent: saving })}</Badge> : null}
                        {p.trialDays ? <Badge>{t("plans.trialBadge", { days: p.trialDays })}</Badge> : null}
                        {!p.price ? <Badge>{t("plans.freeForever")}</Badge> : null}
                      </InlineStack>
                    </BlockStack>
                    {current ? (
                      <Button disabled fullWidth>
                        {t("plans.currentPlan")}
                      </Button>
                    ) : (
                      <Button fullWidth variant={higher ? "primary" : "secondary"} onClick={open}>
                        {higher
                          ? p.trialDays
                            ? t("plans.startTrial", { days: p.trialDays })
                            : t("plans.upgradeTo", { plan: p.name })
                          : t("plans.switchTo", { plan: p.name })}
                      </Button>
                    )}
                    <Divider />
                    <BlockStack gap="200">
                      {features.map((f) => (
                        <InlineStack key={f} gap="200" wrap={false} blockAlign="start">
                          <Box>
                            <Icon source={CheckIcon} tone="success" />
                          </Box>
                          <Text as="span">{f}</Text>
                        </InlineStack>
                      ))}
                    </BlockStack>
                  </BlockStack>
                </Card>
              </div>
            );
          })}
        </InlineGrid>

        <Card>
          <BlockStack gap="200">
            <Text as="h2" variant="headingSm">
              {t("plans.goodToKnow.title")}
            </Text>
            <Text as="p" tone="subdued">
              {t("plans.goodToKnow.approve")}
            </Text>
            <Text as="p" tone="subdued">
              {t("plans.goodToKnow.downgrade")}
            </Text>
            <Text as="p" tone="subdued">
              {t("plans.goodToKnow.devStores")}
            </Text>
          </BlockStack>
        </Card>
      </BlockStack>
    </Page>
  );
}
