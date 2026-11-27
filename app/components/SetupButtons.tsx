import { useEffect, useRef } from "react";
import { useFetcher } from "@remix-run/react";
import { Button, InlineStack } from "@shopify/polaris";
import { MenuIcon, PageAddIcon } from "@shopify/polaris-icons";
import { useAppBridge } from "@shopify/app-bridge-react";

/**
 * "Add to account pages" opens the checkout & accounts editor at the AccountCraft extensions (merchant clicks Add + Save).
 * "Add to menu" puts the page in the customer account menu automatically, named after the page.
 */
export function SetupButtons({ pageId, disabled }: { pageId: string; disabled?: boolean }) {
  const shopify = useAppBridge();
  const menu = useFetcher<{ ok?: boolean; message?: string; error?: string }>({ key: `menu-${pageId}` });
  const link = useFetcher<{ url: string }>({ key: "editor-link" });
  const wantsOpen = useRef(false);
  const handled = useRef<unknown>(null);

  useEffect(() => {
    if (menu.state !== "idle" || !menu.data || handled.current === menu.data) return;
    handled.current = menu.data;
    if (menu.data.message) shopify.toast.show(menu.data.message);
    if (menu.data.error) shopify.toast.show(menu.data.error, { isError: true, duration: 8000 });
  }, [menu.state, menu.data, shopify]);

  useEffect(() => {
    if (link.state === "idle" && link.data?.url && wantsOpen.current) {
      wantsOpen.current = false;
      window.open(link.data.url, "_top");
    }
  }, [link.state, link.data]);

  return (
    <InlineStack gap="200">
      <Button
        icon={PageAddIcon}
        disabled={disabled}
        loading={link.state !== "idle"}
        onClick={() => {
          wantsOpen.current = true;
          link.load("/app/menu");
        }}
      >
        Add to account pages
      </Button>
      <Button
        icon={MenuIcon}
        disabled={disabled}
        loading={menu.state !== "idle"}
        onClick={() => menu.submit({ pageId }, { method: "post", action: "/app/menu" })}
      >
        Add to menu
      </Button>
    </InlineStack>
  );
}
