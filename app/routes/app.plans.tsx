import { useState } from "react";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { Badge, BlockStack, Button, ButtonGroup, Card, Icon, InlineStack, Page, Text } from "@shopify/polaris";
import { CheckIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import { syncPlan } from "../models/shop.server";
import { PLAN_ORDER, PLANS, planRank, yearlySavingPercent } from "../lib/plans";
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

/* Plan cards: equal height, so prices and buttons line up across cards */
const PLANS_CSS = `
.acc-plans{display:grid;gap:16px;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch}
@media (max-width:1080px){.acc-plans{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:620px){.acc-plans{grid-template-columns:minmax(0,1fr)}}
.acc-plan{display:flex;flex-direction:column;background:var(--p-color-bg-surface);border-radius:14px;
  border:1px solid var(--p-color-border);box-shadow:var(--p-shadow-100);padding:20px;min-width:0}
.acc-plan[data-tone="popular"]{border:2px solid var(--ac-violet);padding:19px;box-shadow:0 8px 24px rgba(91,61,245,.14)}
.acc-plan[data-tone="current"]{border:2px solid var(--p-color-border-success);padding:19px}
.acc-plan-top{display:flex;flex-direction:column;gap:12px;padding-bottom:16px;border-bottom:1px solid var(--p-color-border-secondary)}
.acc-plan-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px}
.acc-plan-tagline{min-height:40px}
.acc-plan-price{display:flex;align-items:baseline;gap:4px}
.acc-plan-badges{display:flex;flex-wrap:wrap;gap:6px;min-height:22px}
.acc-plan-features{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}
.acc-plan-features li{display:flex;gap:8px;align-items:flex-start}
.acc-plan-check{flex:0 0 20px}
`;

export default function Plans() {
  const { plan, pricingUrl } = useLoaderData<typeof loader>();
  const { t, tv } = useT();
  const [yearly, setYearly] = useState(false);
  const open = () => window.open(pricingUrl, "_top");

  return (
    <Page fullWidth title={t("plans.title")} subtitle={t("plans.subtitle")}>
      <style>{PLANS_CSS}</style>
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

        <div className="acc-plans">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id];
            const current = id === plan;
            const higher = planRank(id) > planRank(plan);
            const popular = id === "advanced";
            const showYearly = yearly && p.yearlyPrice > 0;
            const saving = yearlySavingPercent(p);
            const features = tv<readonly string[] | undefined>(`plans.defs.${id}.features`) ?? [];
            const tone = current ? "current" : popular ? "popular" : "plain";
            return (
              <div key={id} className="acc-plan" data-tone={tone}>
                <div className="acc-plan-top">
                  <div className="acc-plan-head">
                    <Text as="h2" variant="headingLg">
                      {p.name}
                    </Text>
                    {current ? (
                      <Badge tone="success">{t("plans.yourPlan")}</Badge>
                    ) : popular ? (
                      <Badge tone="info">{t("plans.mostPopular")}</Badge>
                    ) : null}
                  </div>
                  <div className="acc-plan-tagline">
                    <Text as="p" tone="subdued">
                      {t(`plans.defs.${id}.tagline`)}
                    </Text>
                  </div>
                  <div className="acc-plan-price">
                    <Text as="span" variant="heading2xl">
                      {p.price === 0 ? t("plans.free") : `$${showYearly ? p.yearlyPrice : p.price}`}
                    </Text>
                    {p.price ? (
                      <Text as="span" tone="subdued">
                        {showYearly ? t("plans.perYear") : t("plans.perMonth")}
                      </Text>
                    ) : null}
                  </div>
                  <div className="acc-plan-badges">
                    {showYearly && saving ? <Badge tone="success">{t("plans.save", { percent: saving })}</Badge> : null}
                    {p.trialDays ? <Badge>{t("plans.trialBadge", { days: p.trialDays })}</Badge> : null}
                    {!p.price ? <Badge>{t("plans.freeForever")}</Badge> : null}
                  </div>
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
                </div>
                <ul className="acc-plan-features">
                  {features.map((f) => (
                    <li key={f}>
                      <span className="acc-plan-check">
                        <Icon source={CheckIcon} tone="success" />
                      </span>
                      <Text as="span">{f}</Text>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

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
