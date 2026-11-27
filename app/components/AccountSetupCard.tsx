import { useEffect, useRef, useState } from "react";
import { useFetcher } from "@remix-run/react";
import { Badge, BlockStack, Box, Button, Card, Icon, InlineStack, Text } from "@shopify/polaris";
import { CheckCircleIcon, ExternalIcon, RefreshIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";

const DONE_KEY = "acct-editor-added";

/**
 * The whole "show it to customers" setup in one place:
 * 1. (once) open the editor at AccountCraft → merchant clicks Add, then Save
 * 2. automatic: live pages are kept in the customer account menu with their real names
 */
export function AccountSetupCard({ compact = false }: { compact?: boolean }) {
  const shopify = useAppBridge();
  const link = useFetcher<{ url: string }>({ key: "editor-link" });
  const sync = useFetcher<{ ok?: boolean; message?: string; error?: string; missing?: number }>({ key: "menu-sync" });
  const wantsOpen = useRef(false);
  const handled = useRef<unknown>(null);
  const [editorDone, setEditorDone] = useState(false);

  useEffect(() => {
    try {
      setEditorDone(localStorage.getItem(DONE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  const markDone = () => {
    setEditorDone(true);
    try {
      localStorage.setItem(DONE_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (link.state === "idle" && link.data?.url && wantsOpen.current) {
      wantsOpen.current = false;
      markDone();
      window.open(link.data.url, "_top");
    }
  }, [link.state, link.data]);

  useEffect(() => {
    if (sync.state !== "idle" || !sync.data || handled.current === sync.data) return;
    handled.current = sync.data;
    if (sync.data.error) shopify.toast.show(sync.data.error, { isError: true, duration: 8000 });
    else if (sync.data.message) shopify.toast.show(sync.data.message);
  }, [sync.state, sync.data, shopify]);

  const openEditor = () => {
    wantsOpen.current = true;
    link.load("/app/menu");
  };

  if (compact) {
    return (
      <Card>
        <BlockStack gap="200">
          <Text as="h2" variant="headingSm">
            Where customers find it
          </Text>
          <Text as="p" tone="subdued">
            Live pages are added to your customer account menu automatically, using the page name. Hidden pages are taken out.
          </Text>
          {!editorDone ? (
            <Text as="p" tone="caution" variant="bodySm">
              First time? Add AccountCraft to customer accounts once.
            </Text>
          ) : null}
          <InlineStack gap="200">
            {!editorDone ? (
              <Button icon={ExternalIcon} onClick={openEditor} loading={link.state !== "idle"}>
                Open the editor
              </Button>
            ) : null}
            <Button variant="plain" icon={RefreshIcon} loading={sync.state !== "idle"} onClick={() => sync.submit({}, { method: "post", action: "/app/menu" })}>
              Sync menu now
            </Button>
          </InlineStack>
        </BlockStack>
      </Card>
    );
  }

  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="100">
          <Text as="h2" variant="headingMd">
            Show your pages to customers
          </Text>
          <Text as="p" tone="subdued">
            One quick step, then everything is automatic.
          </Text>
        </BlockStack>

        <Step
          n={1}
          done={editorDone}
          title="Add AccountCraft to customer accounts (only once)"
          body="We'll open Shopify's editor right at AccountCraft. Click “Add” next to AccountCraft pages, then click “Save”."
        >
          <InlineStack gap="200" blockAlign="center">
            <Button variant={editorDone ? "secondary" : "primary"} icon={ExternalIcon} onClick={openEditor} loading={link.state !== "idle"}>
              {editorDone ? "Open the editor again" : "Open the editor"}
            </Button>
            {!editorDone ? (
              <Button variant="plain" onClick={markDone}>
                I've already done this
              </Button>
            ) : null}
          </InlineStack>
        </Step>

        <Step
          n={2}
          done={editorDone}
          auto
          title="Your menu updates itself"
          body="Every live page is added to your customer account menu with its name. Rename, hide or delete a page and the menu follows."
        >
          <InlineStack>
            <Button variant="plain" icon={RefreshIcon} loading={sync.state !== "idle"} onClick={() => sync.submit({}, { method: "post", action: "/app/menu" })}>
              Sync menu now
            </Button>
          </InlineStack>
        </Step>
      </BlockStack>
    </Card>
  );
}

function Step({
  n,
  done,
  auto,
  title,
  body,
  children,
}: {
  n: number;
  done: boolean;
  auto?: boolean;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <Box padding="400" borderRadius="300" background={done ? "bg-surface-success" : "bg-surface-secondary"}>
      <InlineStack gap="300" wrap={false} blockAlign="start">
        <Box minWidth="28px">
          {done ? (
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
              {n}
            </div>
          )}
        </Box>
        <BlockStack gap="200">
          <InlineStack gap="200" blockAlign="center">
            <Text as="h3" variant="headingSm">
              {title}
            </Text>
            {auto ? <Badge tone="success">Automatic</Badge> : null}
          </InlineStack>
          <Text as="p" tone="subdued">
            {body}
          </Text>
          {children}
        </BlockStack>
      </InlineStack>
    </Box>
  );
}
