import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate, useSearchParams } from "@remix-run/react";
import { Badge, Banner, BlockStack, Box, Button, Card, Icon, InlineGrid, InlineStack, Page, Text } from "@shopify/polaris";
import { LockIcon, PlusIcon } from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import { syncCustomerMenus } from "../lib/navigation.server";
import prisma from "../db.server";
import { getShop } from "../models/shop.server";
import { createPage, LimitError } from "../models/pages.server";
import { localizedBlockMap, localizedTemplates } from "../lib/catalog";
import { PLANS, hasPlan, type PlanId } from "../lib/plans";
import { iconFor } from "../components/icons";
import { slotName } from "../lib/slots";
import { useT } from "../i18n/react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const [shopRow, count] = await Promise.all([getShop(session.shop), prisma.page.count({ where: { shop: session.shop } })]);
  return json({ plan: shopRow.plan as PlanId, count });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  const shopRow = await getShop(session.shop);
  try {
    const page = await createPage(
      session.shop,
      shopRow.plan as PlanId,
      String(form.get("template") || "") || null,
      Number(form.get("slot")) || 0,
      request,
    );
    await syncCustomerMenus(admin, session.shop); // a new live page shows up in the menu right away
    return redirect(`/app/pages/${page.id}?created=1`);
  } catch (e) {
    if (e instanceof LimitError) return json({ error: e.message }, { status: 400 });
    throw e;
  }
};

export default function NewPage() {
  const { plan, count } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ error?: string }>();
  const navigate = useNavigate();
  const { t, lang } = useT();
  const blockMap = localizedBlockMap(lang);
  const templates = localizedTemplates(lang);
  const atLimit = count >= PLANS[plan].maxPages;
  const busy = fetcher.state !== "idle";
  // Which template is being created right now ("" = blank page), so only that button spins
  const pending = busy ? String(fetcher.formData?.get("template") ?? "") : null;

  // Coming from an empty menu link row ("Add a page" next to AccountCraft page N) keeps that link
  const [params] = useSearchParams();
  const slot = params.get("slot") || "";
  const create = (template: string) => fetcher.submit({ template, slot }, { method: "post" });

  return (
    <Page
      title={t("newPage.title")}
      subtitle={slot ? t("newPage.subtitleSlot", { link: slotName(Number(slot)) }) : t("newPage.subtitle")}
      backAction={{ content: t("newPage.back"), url: "/app/pages" }}
    >
      <BlockStack gap="400">
        {atLimit ? (
          <Banner
            tone="warning"
            title={t("newPage.limitBanner.title")}
            action={{ content: t("common.seePlans"), url: "/app/plans" }}
          >
            <p>{t("newPage.limitBanner.body", { plan: PLANS[plan].name, max: PLANS[plan].maxPages })}</p>
          </Banner>
        ) : null}
        {fetcher.data?.error ? (
          <Banner tone="critical">
            <p>{fetcher.data.error}</p>
          </Banner>
        ) : null}

        <InlineGrid columns={{ xs: 1, sm: 2, lg: 3 }} gap="400">
          {templates.map((tpl) => {
            const locked = !hasPlan(plan, tpl.minPlan);
            return (
              <Card key={tpl.id}>
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="start">
                    <Box background="bg-fill-info-secondary" borderRadius="300" padding="300">
                      <Icon source={iconFor(tpl.icon)} tone="info" />
                    </Box>
                    {locked ? (
                      <Badge tone="info" icon={LockIcon}>
                        {t("newPage.planBadge", { plan: PLANS[tpl.minPlan].name })}
                      </Badge>
                    ) : null}
                  </InlineStack>
                  <BlockStack gap="100">
                    <Text as="h3" variant="headingMd">
                      {tpl.name}
                    </Text>
                    <Text as="p" tone="subdued">
                      {tpl.description}
                    </Text>
                  </BlockStack>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {t("newPage.includes", { blocks: tpl.blocks.map((b) => blockMap[b.type]?.name).join(", ") })}
                  </Text>
                  {locked ? (
                    <Button onClick={() => navigate("/app/plans")}>{t("newPage.upgradeToUse")}</Button>
                  ) : (
                    <Button
                      variant="primary"
                      disabled={atLimit || (busy && pending !== tpl.id)}
                      loading={pending === tpl.id}
                      onClick={() => create(tpl.id)}
                    >
                      {t("newPage.useTemplate")}
                    </Button>
                  )}
                </BlockStack>
              </Card>
            );
          })}
          <Card>
            <BlockStack gap="300">
              <Box background="bg-fill-secondary" borderRadius="300" padding="300" width="48px">
                <Icon source={PlusIcon} />
              </Box>
              <BlockStack gap="100">
                <Text as="h3" variant="headingMd">
                  {t("newPage.blank.title")}
                </Text>
                <Text as="p" tone="subdued">
                  {t("newPage.blank.body")}
                </Text>
              </BlockStack>
              <Button disabled={atLimit || (busy && pending !== "")} loading={pending === ""} onClick={() => create("")}>
                {t("newPage.blank.action")}
              </Button>
            </BlockStack>
          </Card>
        </InlineGrid>
      </BlockStack>
    </Page>
  );
}
