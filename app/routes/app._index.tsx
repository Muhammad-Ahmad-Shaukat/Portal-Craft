import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
  CalloutCard,
  Button,
  Card,
  Icon,
  InlineGrid,
  InlineStack,
  Layout,
  Page,
  ProgressBar,
  Spinner,
  Text,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { syncCustomerMenus } from "../lib/navigation.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { createPage, LimitError } from "../models/pages.server";
import { TEMPLATES } from "../lib/catalog";
import { PLANS, formatLimit, hasPlan, type PlanId } from "../lib/plans";
import { iconFor } from "../components/icons";
import { AccountSetupCard } from "../components/AccountSetupCard";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  // "Show the setup guide again" link from the User guide
  if (new URL(request.url).searchParams.get("guide") === "1") {
    await prisma.shop.updateMany({ where: { shop }, data: { setupDismissed: false } });
  }
  const [shopRow, pageCount, openRequests, activeDeals] = await Promise.all([
    getShop(shop),
    prisma.page.count({ where: { shop } }),
    prisma.supportRequest.count({ where: { shop, status: "open" } }),
    prisma.deal.count({ where: { shop, active: true } }),
  ]);
  return json({
    shop,
    plan: shopRow.plan as PlanId,
    setupDismissed: shopRow.setupDismissed,
    pageCount,
    openRequests,
    activeDeals,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = form.get("intent");
  if (intent === "dismiss") {
    await prisma.shop.update({ where: { shop: session.shop }, data: { setupDismissed: true } });
    return json({ ok: true });
  }
  if (intent === "create") {
    const shopRow = await getShop(session.shop);
    try {
      const page = await createPage(session.shop, shopRow.plan as PlanId, String(form.get("template") || "") || null);
      await syncCustomerMenus(admin, session.shop); // a new live page shows up in the menu right away
      return redirect(`/app/pages/${page.id}?created=1`);
    } catch (e) {
      if (e instanceof LimitError) return json({ error: e.message }, { status: 400 });
      throw e;
    }
  }
  return json({ ok: false });
};

export default function Home() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ error?: string }>();
  const navigate = useNavigate();
  const plan = PLANS[data.plan];
  const quick = TEMPLATES.slice(0, 8);
  // Which template card is being created right now (only that card shows a spinner)
  const creating =
    fetcher.state !== "idle" && fetcher.formData?.get("intent") === "create" ? String(fetcher.formData.get("template")) : null;

  return (
    <Page>
      <TitleBar title="AccountCraft" />
      <BlockStack gap="500">
        <BlockStack gap="100">
          <Text as="h1" variant="headingXl">
            Welcome to AccountCraft 👋
          </Text>
          <Text as="p" tone="subdued">
            Add helpful pages to your customers' accounts — invoices, order tracking, special deals and more. No coding needed.
          </Text>
          <InlineStack gap="200">
            <Button variant="plain" url="/app/help">
              New here? Read the user guide
            </Button>
          </InlineStack>
        </BlockStack>

        {fetcher.data?.error ? (
          <Banner tone="warning" title="Upgrade needed" action={{ content: "See plans", url: "/app/plans" }}>
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}

        {data.pageCount === 0 ? (
          <CalloutCard
            title="Start with your first page"
            illustration="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            primaryAction={{ content: "Choose a template", url: "/app/pages/new" }}
          >
            <p>Pick a ready-made page like Order tracking, Invoices or Special deals. You can change every word later.</p>
          </CalloutCard>
        ) : null}

        <AccountSetupCard />

        <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="400">
          <Stat
            label="Pages used"
            value={`${data.pageCount} / ${formatLimit(plan.maxPages)}`}
            progress={Number.isFinite(plan.maxPages) ? (data.pageCount / plan.maxPages) * 100 : undefined}
            action={{ label: "Manage pages", url: "/app/pages" }}
          />
          <Stat label="Open requests" value={String(data.openRequests)} action={{ label: "View inbox", url: "/app/requests" }} />
          <Stat label="Active deals" value={String(data.activeDeals)} action={{ label: "Manage deals", url: "/app/deals" }} />
          <Stat label="Your plan" value={plan.name} action={{ label: "Compare plans", url: "/app/plans" }} />
        </InlineGrid>

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between">
                  <Text as="h2" variant="headingMd">
                    Start from a template
                  </Text>
                  <Button variant="plain" url="/app/pages/new">
                    See all
                  </Button>
                </InlineStack>
                <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="300">
                  {quick.map((t) => {
                    const locked = !hasPlan(data.plan, t.minPlan);
                    return (
                      <fetcher.Form method="post" key={t.id}>
                        <input type="hidden" name="intent" value="create" />
                        <input type="hidden" name="template" value={t.id} />
                        <button
                          type={locked ? "button" : "submit"}
                          disabled={Boolean(creating)}
                          aria-busy={creating === t.id}
                          onClick={locked ? () => navigate("/app/plans") : undefined}
                          style={{
                            all: "unset",
                            textAlign: "left",
                            cursor: creating ? "wait" : "pointer",
                            opacity: creating && creating !== t.id ? 0.5 : 1,
                            display: "block",
                            width: "100%",
                            boxSizing: "border-box",
                          }}
                        >
                          <Box padding="300" borderRadius="300" borderWidth="025" borderColor="border" minHeight="100%">
                            <BlockStack gap="200">
                              <InlineStack align="space-between">
                                <Box background="bg-fill-secondary" borderRadius="200" padding="150">
                                  <Icon source={iconFor(t.icon)} />
                                </Box>
                                {creating === t.id ? (
                                  <Spinner size="small" accessibilityLabel="Creating page" />
                                ) : locked ? (
                                  <Badge tone="info">{PLANS[t.minPlan].name}</Badge>
                                ) : null}
                              </InlineStack>
                              <Text as="span" variant="headingSm">
                                {t.name}
                              </Text>
                            </BlockStack>
                          </Box>
                        </button>
                      </fetcher.Form>
                    );
                  })}
                </InlineGrid>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

function Stat({
  label,
  value,
  progress,
  action,
}: {
  label: string;
  value: string;
  progress?: number;
  action: { label: string; url: string };
}) {
  return (
    <Card>
      <BlockStack gap="200">
        <Text as="span" tone="subdued" variant="bodySm">
          {label}
        </Text>
        <Text as="p" variant="headingLg">
          {value}
        </Text>
        {progress !== undefined ? (
          <ProgressBar progress={Math.min(progress, 100)} size="small" tone={progress >= 100 ? "critical" : "primary"} />
        ) : null}
        <Button variant="plain" url={action.url}>
          {action.label}
        </Button>
      </BlockStack>
    </Card>
  );
}
