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
import { BLOCKS } from "../lib/catalog";
import { PLANS } from "../lib/plans";
import { iconFor } from "../components/icons";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

const SECTIONS = [
  { id: "start", title: "Getting started" },
  { id: "pages", title: "Pages & menu links" },
  { id: "blocks", title: "Blocks explained" },
  { id: "deals", title: "Special deals" },
  { id: "orders", title: "Edit or cancel orders" },
  { id: "wishlist", title: "Wishlist button" },
  { id: "requests", title: "Customer requests" },
  { id: "plans", title: "Plans & billing" },
  { id: "faq", title: "Troubleshooting" },
];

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

function Faq({ q, children }: { q: string; children: ReactNode }) {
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
      <Collapsible open={open} id={`faq-${q}`}>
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
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <Page title="User guide" subtitle="Everything you need to set up AccountCraft — no coding needed">
      <Layout>
        <Layout.Section variant="oneThird">
          <div style={{ position: "sticky", top: 16 }}>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingSm">
                  Contents
                </Text>
                {SECTIONS.map((s) => (
                  <Button key={s.id} variant="plain" textAlign="left" onClick={() => jump(s.id)}>
                    {s.title}
                  </Button>
                ))}
              </BlockStack>
            </Card>
          </div>
        </Layout.Section>

        <Layout.Section>
          <BlockStack gap="400">
            <Section id="start" title="Getting started">
              <Text as="p">
                AccountCraft adds extra pages to your customers' accounts — like invoices, order tracking or special deals. Setup
                takes about a minute:
              </Text>
              <List type="number">
                <List.Item>
                  <strong>Create a page</strong> in Account pages › Add page. Pick a template, change the text, press Save.
                </List.Item>
                <List.Item>
                  <strong>Add AccountCraft to customer accounts (only once)</strong>: click “Open the editor”. Shopify's editor
                  opens right at AccountCraft — click <strong>Add</strong>, then <strong>Save</strong>.
                </List.Item>
                <List.Item>
                  <strong>That's it.</strong> Your live pages appear in the customer account menu automatically, with their names.
                </List.Item>
              </List>
              <InlineStack gap="200">
                <Button variant="primary" url="/app/pages/new">
                  Create a page
                </Button>
                <Button url="/app/pages">Go to Account pages</Button>
              </InlineStack>
            </Section>

            <Section id="pages" title="Pages & the menu">
              <List>
                <List.Item>
                  <strong>Live pages are in the menu automatically</strong>, named after the page. Rename a page and the menu item
                  is renamed too.
                </List.Item>
                <List.Item>
                  <strong>Hide a page</strong> with the “Hide” button — it's taken out of the menu until you make it live again.
                  Deleting a page removes it from the menu as well.
                </List.Item>
                <List.Item>
                  <strong>Menu didn't update?</strong> Click “Sync menu now” on the Account pages screen.
                </List.Item>
                <List.Item>
                  Behind the scenes each page uses a <strong>menu link</strong> (“AccountCraft page 1”, “2”…). You only see these
                  names in Shopify's editor — you never need to set them up yourself.
                </List.Item>
              </List>
            </Section>

            <Section id="blocks" title="Blocks explained">
              <Text as="p">Pages are built from blocks. Click a block in the editor (or in the preview) to change it.</Text>
              <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                {BLOCKS.map((b) => (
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

            <Section id="deals" title="Special deals">
              <List type="number">
                <List.Item>Create a discount code in Shopify's Discounts section (if you haven't already).</List.Item>
                <List.Item>In AccountCraft › Special deals, click “Add deal”, pick the code and give it a friendly title.</List.Item>
                <List.Item>Add a “Special deals” block to a page (or use the “Special deals for you” template).</List.Item>
              </List>
              <Text as="p" tone="subdued">
                On Pro you can show a deal only to customers with a tag (like VIP) and set start and end dates. Customers can copy
                the code or tap the button to apply it.
              </Text>
            </Section>

            <Section id="orders" title="Edit or cancel orders">
              <Text as="p">
                Let customers fix mistakes themselves for a short time after ordering — fewer support emails for you.
              </Text>
              <List>
                <List.Item>Choose the time limit (5 minutes to 24 hours, or custom) in Settings.</List.Item>
                <List.Item>Customers can cancel the order and/or change the delivery address (street, city, postcode, phone).</List.Item>
                <List.Item>Once an order ships it can't be changed, even inside the time limit.</List.Item>
                <List.Item>
                  A “Change or cancel” button appears on the order itself. Turn it on once by adding “AccountCraft: Change or
                  cancel order” in the checkout & accounts editor.
                </List.Item>
                <List.Item>Every change is listed at the bottom of Customer requests.</List.Item>
              </List>
            </Section>

            <Section id="wishlist" title="Wishlist button">
              <List type="number">
                <List.Item>Go to Online Store › Themes › Customize.</List.Item>
                <List.Item>Open a product page, click “Add block” and choose “Wishlist button” (under Apps).</List.Item>
                <List.Item>Add a page with the Wishlist template so customers can see what they saved.</List.Item>
              </List>
              <InlineStack>
                <Button url="shopify:admin/themes" target="_top">
                  Open themes
                </Button>
              </InlineStack>
            </Section>

            <Section id="requests" title="Customer requests">
              <Text as="p">
                When customers use a “Return / support form” block, their request lands in Customer requests. Change the status as
                you work on it (New › In progress › Done) and use “Reply by email” to answer. Customers see the status on their
                page.
              </Text>
            </Section>

            <Section id="plans" title="Plans & billing">
              <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
                {(["free", "advanced", "pro"] as const).map((id) => (
                  <Box key={id} padding="300" borderWidth="025" borderColor="border" borderRadius="200">
                    <BlockStack gap="100">
                      <Text as="span" variant="headingSm">
                        {PLANS[id].name}
                      </Text>
                      <Text as="span" tone="subdued" variant="bodySm">
                        {PLANS[id].price
                          ? `$${PLANS[id].price}/month or $${PLANS[id].yearlyPrice}/year · ${PLANS[id].trialDays}-day free trial`
                          : "Free"}
                      </Text>
                      <Text as="span" variant="bodySm">
                        {Number.isFinite(PLANS[id].maxPages) ? `${PLANS[id].maxPages} pages` : "Unlimited pages"}
                      </Text>
                    </BlockStack>
                  </Box>
                ))}
              </InlineGrid>
              <Text as="p" tone="subdued">
                Billing goes through your Shopify bill. Downgrading never deletes anything — extra pages are hidden until you
                upgrade again.
              </Text>
              <InlineStack>
                <Button url="/app/plans">Compare plans</Button>
              </InlineStack>
            </Section>

            <Section id="faq" title="Troubleshooting">
              <BlockStack gap="300">
                <Faq q="My page isn't in the customer account menu">
                  Make sure the page is live, then click “Sync menu now” on the Account pages screen. If it still doesn't show,
                  click “Open the editor” and check that AccountCraft is added and saved.
                </Faq>
                <Faq q="Customers see “This page isn't available right now”">
                  The page is hidden or is over your plan's page limit. Click “Make live” on the page, or upgrade your plan.
                </Faq>
                <Faq q="Customers see “This page hasn't been set up yet”">
                  An old menu item points to a page you deleted. Click “Sync menu now” and it will be removed.
                </Faq>
                <Faq q="Orders, invoices or deals say “Please log in”">
                  Customers have to be logged in to see their orders, invoices, deals and wishlist. To test it yourself, log in
                  to your store as a customer (not from the editor preview) and open the page again. If it still happens, contact
                  AccountCraft support and tell us which page you were on.
                </Faq>
                <Faq q="Old orders don't show up">
                  Shopify only shares orders from the last 60 days with apps unless extra access has been approved.
                </Faq>
                <Faq q="Can I change colours and fonts?">
                  Pages automatically use your store's branding. Change it in Settings › Checkout › Customize › Branding.
                </Faq>
              </BlockStack>
            </Section>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
