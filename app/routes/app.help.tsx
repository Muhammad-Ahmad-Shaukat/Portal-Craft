import { useState, type ReactNode } from "react";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import {
  Badge,
  BlockStack,
  Box,
  Button,
  Card,
  Collapsible,
  Icon,
  InlineGrid,
  InlineStack,
  Layout,
  List,
  Page,
  Text,
} from "@shopify/polaris";
import { ChevronDownIcon, ChevronUpIcon } from "@shopify/polaris-icons";
import { localizedBlocks } from "../lib/catalog";
import { PLANS } from "../lib/plans";
import { iconFor } from "../components/icons";
import { SUPPORT_EMAIL } from "../lib/support";
import { useT } from "../i18n/react";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

const SECTION_IDS = ["start", "pages", "blocks", "deals", "orders", "wishlist", "requests", "plans", "faq"] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div id={id} style={{ scrollMarginTop: 16 }}>
      <Card>
        <BlockStack gap="300">
          <Text as="h2" variant="headingLg">
            {title}
          </Text>
          {children}
        </BlockStack>
      </Card>
    </div>
  );
}

function Faq({ id, q, children }: { id: string; q: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Box borderBlockStartWidth="025" borderColor="border" paddingBlockStart="300">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}
      >
        <InlineStack align="space-between" blockAlign="center" wrap={false}>
          <Text as="span" variant="headingSm">
            {q}
          </Text>
          <Icon source={open ? ChevronUpIcon : ChevronDownIcon} />
        </InlineStack>
      </button>
      <Collapsible open={open} id={`faq-${id}`}>
        <Box paddingBlockStart="200">
          <Text as="p" tone="subdued">
            {children}
          </Text>
        </Box>
      </Collapsible>
    </Box>
  );
}

export default function Help() {
  const { t, tv, lang } = useT();
  const blocks = localizedBlocks(lang);
  const faqs = tv<ReadonlyArray<{ q: string; a: string }>>("help.faq.items") ?? [];
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <Page title={t("help.title")} subtitle={t("help.subtitle")}>
      <Layout>
        <Layout.Section variant="oneThird">
          <div style={{ position: "sticky", top: 16 }}>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingSm">
                  {t("help.contents")}
                </Text>
                {SECTION_IDS.map((id) => (
                  <Button key={id} variant="plain" textAlign="left" onClick={() => jump(id)}>
                    {t(`help.sections.${id}`)}
                  </Button>
                ))}
              </BlockStack>
            </Card>
          </div>
        </Layout.Section>

        <Layout.Section>
          <BlockStack gap="400">
            <Section id="start" title={t("help.start.title")}>
              <Text as="p">{t("help.start.intro")}</Text>
              <List type="number">
                <List.Item>
                  <strong>{t("help.start.createBold")}</strong>
                  {t("help.start.createRest")}
                </List.Item>
                <List.Item>
                  <strong>{t("help.start.addBold")}</strong>
                  {t("help.start.addRest1")}
                  <strong>{t("help.start.addAdd")}</strong>
                  {t("help.start.addRest2")}
                  <strong>{t("help.start.addSave")}</strong>
                  {t("help.start.addRest3")}
                </List.Item>
                <List.Item>
                  <strong>{t("help.start.doneBold")}</strong>
                  {t("help.start.doneRest")}
                </List.Item>
              </List>
              <InlineStack gap="200">
                <Button variant="primary" url="/app/pages/new">
                  {t("help.start.createButton")}
                </Button>
                <Button url="/app/pages">{t("help.start.pagesButton")}</Button>
              </InlineStack>
            </Section>

            <Section id="pages" title={t("help.pages.title")}>
              <List>
                <List.Item>
                  <strong>{t("help.pages.liveBold")}</strong>
                  {t("help.pages.liveRest")}
                </List.Item>
                <List.Item>
                  <strong>{t("help.pages.hideBold")}</strong>
                  {t("help.pages.hideRest")}
                </List.Item>
                <List.Item>
                  <strong>{t("help.pages.syncBold")}</strong>
                  {t("help.pages.syncRest")}
                </List.Item>
                <List.Item>
                  {t("help.pages.linkBefore")}
                  <strong>{t("help.pages.linkBold")}</strong>
                  {t("help.pages.linkAfter")}
                </List.Item>
              </List>
            </Section>

            <Section id="blocks" title={t("help.blocks.title")}>
              <Text as="p">{t("help.blocks.intro")}</Text>
              <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                {blocks.map((b) => (
                  <InlineStack key={b.type} gap="300" wrap={false} blockAlign="start">
                    <Box background="bg-fill-info-secondary" borderRadius="200" padding="150">
                      <Icon source={iconFor(b.icon)} tone="info" />
                    </Box>
                    <BlockStack gap="050">
                      <InlineStack gap="150" blockAlign="center">
                        <Text as="span" variant="headingSm">
                          {b.name}
                        </Text>
                        {b.minPlan !== "free" ? <Badge size="small">{PLANS[b.minPlan].name}</Badge> : null}
                      </InlineStack>
                      <Text as="span" tone="subdued" variant="bodySm">
                        {b.description}
                      </Text>
                    </BlockStack>
                  </InlineStack>
                ))}
              </InlineGrid>
            </Section>

            <Section id="deals" title={t("help.deals.title")}>
              <List type="number">
                <List.Item>{t("help.deals.steps.discount")}</List.Item>
                <List.Item>{t("help.deals.steps.add")}</List.Item>
                <List.Item>{t("help.deals.steps.block")}</List.Item>
              </List>
              <Text as="p" tone="subdued">
                {t("help.deals.note")}
              </Text>
            </Section>

            <Section id="orders" title={t("help.orders.title")}>
              <Text as="p">{t("help.orders.intro")}</Text>
              <List>
                <List.Item>{t("help.orders.items.limit")}</List.Item>
                <List.Item>{t("help.orders.items.what")}</List.Item>
                <List.Item>{t("help.orders.items.shipped")}</List.Item>
                <List.Item>{t("help.orders.items.button")}</List.Item>
                <List.Item>{t("help.orders.items.log")}</List.Item>
              </List>
            </Section>

            <Section id="wishlist" title={t("help.wishlist.title")}>
              <List type="number">
                <List.Item>{t("help.wishlist.steps.themes")}</List.Item>
                <List.Item>{t("help.wishlist.steps.block")}</List.Item>
                <List.Item>{t("help.wishlist.steps.page")}</List.Item>
              </List>
              <InlineStack>
                <Button url="shopify:admin/themes" target="_top">
                  {t("help.wishlist.button")}
                </Button>
              </InlineStack>
            </Section>

            <Section id="requests" title={t("help.requests.title")}>
              <Text as="p">{t("help.requests.body")}</Text>
            </Section>

            <Section id="plans" title={t("help.plans.title")}>
              <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="300">
                {(["free", "advanced", "pro", "premium"] as const).map((id) => (
                  <Box key={id} padding="300" borderWidth="025" borderColor="border" borderRadius="200">
                    <BlockStack gap="100">
                      <Text as="span" variant="headingSm">
                        {PLANS[id].name}
                      </Text>
                      <Text as="span" tone="subdued" variant="bodySm">
                        {PLANS[id].price
                          ? t("help.plans.paidPrice", {
                              price: `$${PLANS[id].price}`,
                              yearly: `$${PLANS[id].yearlyPrice}`,
                              days: PLANS[id].trialDays,
                            })
                          : t("help.plans.free")}
                      </Text>
                      <Text as="span" variant="bodySm">
                        {Number.isFinite(PLANS[id].maxPages)
                          ? t("help.plans.pages", { count: PLANS[id].maxPages })
                          : t("help.plans.unlimitedPages")}
                      </Text>
                    </BlockStack>
                  </Box>
                ))}
              </InlineGrid>
              <Text as="p" tone="subdued">
                {t("help.plans.note")}
              </Text>
              <InlineStack>
                <Button url="/app/plans">{t("help.plans.compare")}</Button>
              </InlineStack>
            </Section>

            <Section id="faq" title={t("help.faq.title")}>
              <BlockStack gap="300">
                {faqs.map((f, i) => (
                  <Faq key={i} id={String(i)} q={f.q}>
                    {f.a}
                  </Faq>
                ))}
              </BlockStack>
            </Section>

            <Card>
              <InlineStack align="space-between" blockAlign="center" gap="400">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">
                    {t("help.contact.title")}
                  </Text>
                  <Text as="p" tone="subdued">
                    {t("help.contact.body")}
                  </Text>
                </BlockStack>
                <Button variant="primary" url={`mailto:${SUPPORT_EMAIL}`} target="_blank">
                  {`${t("help.contact.button")} · ${SUPPORT_EMAIL}`}
                </Button>
              </InlineStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
