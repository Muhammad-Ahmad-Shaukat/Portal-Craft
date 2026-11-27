import { useState } from "react";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { Badge, BlockStack, Box, Button, ButtonGroup, Card, Divider, Icon, InlineGrid, InlineStack, Page, Text } from "@shopify/polaris";
import { CheckIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import { getShop } from "../models/shop.server";
import { PLAN_ORDER, PLANS, planRank, yearlySavingPercent, type PlanId } from "../lib/plans";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shopRow = await getShop(session.shop);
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
    plan: shopRow.plan as PlanId,
    // Shopify Managed Pricing hosts the plan picker and handles approval + billing
    pricingUrl: `https://admin.shopify.com/store/${storeHandle}/charges/${appHandle}/pricing_plans`,
  });
};

export default function Plans() {
  const { plan, pricingUrl } = useLoaderData<typeof loader>();
  const [yearly, setYearly] = useState(false);
  const open = () => window.open(pricingUrl, "_top");

  return (
    <Page title="Plans" subtitle="Change or cancel any time. Charges appear on your Shopify bill.">
      <BlockStack gap="500">
        <InlineStack align="center">
          <ButtonGroup variant="segmented">
            <Button pressed={!yearly} onClick={() => setYearly(false)}>
              Monthly
            </Button>
            <Button pressed={yearly} onClick={() => setYearly(true)}>
              Yearly — save up to 18%
            </Button>
          </ButtonGroup>
        </InlineStack>

        <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id];
            const current = id === plan;
            const higher = planRank(id) > planRank(plan);
            const popular = id === "advanced";
            const showYearly = yearly && p.yearlyPrice > 0;
            const saving = yearlySavingPercent(p);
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
                      {current ? <Badge tone="success">Your plan</Badge> : popular ? <Badge tone="info">Most popular</Badge> : null}
                    </InlineStack>
                    <Text as="p" tone="subdued">
                      {p.tagline}
                    </Text>
                    <BlockStack gap="100">
                      <InlineStack gap="100" blockAlign="end">
                        <Text as="span" variant="heading2xl">
                          {p.price === 0 ? "Free" : `$${showYearly ? p.yearlyPrice : p.price}`}
                        </Text>
                        {p.price ? (
                          <Text as="span" tone="subdued">
                            {showYearly ? "/ year" : "/ month"}
                          </Text>
                        ) : null}
                      </InlineStack>
                      <InlineStack gap="200">
                        {showYearly && saving ? <Badge tone="success">{`Save ${saving}%`}</Badge> : null}
                        {p.trialDays ? <Badge>{`${p.trialDays}-day free trial`}</Badge> : null}
                        {!p.price ? <Badge>Free forever</Badge> : null}
                      </InlineStack>
                    </BlockStack>
                    {current ? (
                      <Button disabled fullWidth>
                        Current plan
                      </Button>
                    ) : (
                      <Button fullWidth variant={higher ? "primary" : "secondary"} onClick={open}>
                        {higher ? (p.trialDays ? `Start ${p.trialDays}-day free trial` : `Upgrade to ${p.name}`) : `Switch to ${p.name}`}
                      </Button>
                    )}
                    <Divider />
                    <BlockStack gap="200">
                      {p.features.map((f) => (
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
              Good to know
            </Text>
            <Text as="p" tone="subdued">
              • Clicking a plan opens Shopify's secure plan page, where you approve the charge. You can pick monthly or yearly
              billing there.
            </Text>
            <Text as="p" tone="subdued">
              • If you downgrade, nothing is deleted — extra pages and features are hidden from customers until you upgrade again.
            </Text>
            <Text as="p" tone="subdued">
              • Development stores can test every plan for free.
            </Text>
          </BlockStack>
        </Card>
      </BlockStack>
    </Page>
  );
}
