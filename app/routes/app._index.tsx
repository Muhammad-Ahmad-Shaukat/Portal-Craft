import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  Badge,
  Banner,
  BlockStack,
  Box,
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
import { CheckCircleIcon } from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { createPage, LimitError } from "../models/pages.server";
import { TEMPLATES } from "../lib/catalog";
import { PLANS, formatLimit, hasPlan, type PlanId } from "../lib/plans";
import { iconFor } from "../components/icons";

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
  const { session } = await authenticate.admin(request);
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
      return redirect(`/app/pages/${page.id}?created=1`);
    } catch (e) {
      if (e instanceof LimitError) return json({ error: e.message }, { status: 400 });
      throw e;
    }
  }
  return json({ ok: false });
};

const STEPS_KEY = "acct-setup-steps";

export default function Home() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ error?: string }>();
  const navigate = useNavigate();
  const plan = PLANS[data.plan];
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(STEPS_KEY) || "{}"));
    } catch {
      /* ignore */
    }
  }, []);
  const mark = (k: string) => {
    const next = { ...done, [k]: true };
    setDone(next);
    try {
      localStorage.setItem(STEPS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const steps = [
    {
      key: "page",
      title: "Create your first page",
      body: "Pick a ready-made template like Order tracking or Invoices. You can change everything later.",
      complete: data.pageCount > 0,
      action: (
        <Button variant="primary" onClick={() => navigate("/app/pages/new")}>
          Choose a template
        </Button>
      ),
    },
    {
      key: "editor",
      title: "Turn on your menu links",
      body: `Each page you create gets a menu link like “AccountCraft page 1”. In Settings › Checkout › Customize, switch to a customer account page, open Apps and add the links your pages use${
        hasPlan(data.plan, "advanced") ? " (plus “AccountCraft: Change or cancel order”)" : ""
      }.`,
      complete: Boolean(done.editor),
      action: (
        <InlineStack gap="200">
          <Button url="shopify:admin/settings/checkout" target="_top">
            Open checkout & accounts editor
          </Button>
          <Button variant="plain" onClick={() => mark("editor")}>
            I've done this
          </Button>
        </InlineStack>
      ),
    },
    {
      key: "menu",
      title: "Add your pages to the account menu",
      body: "Go to Content › Menus › Customer account menu, click “Add menu item”, choose the page’s menu link (for example “AccountCraft page 1”) and give it the page’s name. Account pages › “How to add to menu” shows the exact link for each page.",
      complete: Boolean(done.menu),
      action: (
        <InlineStack gap="200">
          <Button url="shopify:admin/content/menus" target="_top">
            Open menus
          </Button>
          <Button variant="plain" onClick={() => mark("menu")}>
            I've done this
          </Button>
        </InlineStack>
      ),
    },
  ];
  const completed = steps.filter((s) => s.complete).length;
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

        {!data.setupDismissed && (
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between" blockAlign="center">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">
                    Get set up in 3 steps
                  </Text>
                  <Text as="p" tone="subdued">
                    {completed} of {steps.length} done
                  </Text>
                </BlockStack>
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="dismiss" />
                  <Button variant="plain" submit>
                    Hide guide
                  </Button>
                </fetcher.Form>
              </InlineStack>
              <ProgressBar progress={(completed / steps.length) * 100} size="small" tone="success" />
              <BlockStack gap="300">
                {steps.map((s, i) => (
                  <Box
                    key={s.key}
                    padding="400"
                    borderRadius="300"
                    background={s.complete ? "bg-surface-success" : "bg-surface-secondary"}
                  >
                    <InlineStack gap="300" wrap={false} blockAlign="start">
                      <Box minWidth="28px">
                        {s.complete ? (
                          <Icon source={CheckCircleIcon} tone="success" />
                        ) : (
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 99,
                              border: "2px solid #8a8a8a",
                              display: "grid",
                              placeItems: "center",
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {i + 1}
                          </div>
                        )}
                      </Box>
                      <BlockStack gap="200">
                        <Text as="h3" variant="headingSm">
                          {s.title}
                        </Text>
                        <Text as="p" tone="subdued">
                          {s.body}
                        </Text>
                        {!s.complete && <div>{s.action}</div>}
                      </BlockStack>
                    </InlineStack>
                  </Box>
                ))}
              </BlockStack>
            </BlockStack>
          </Card>
        )}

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
