import { useEffect } from "react";
import { useNavigation } from "@remix-run/react";
import { BlockStack, Card, InlineGrid, Layout, SkeletonBodyText, SkeletonDisplayText, SkeletonPage } from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";

/** True while the app is moving to a different screen (not for saves on the same screen). */
export function useScreenChange() {
  const navigation = useNavigation();
  const changing =
    navigation.state === "loading" &&
    Boolean(navigation.location) &&
    navigation.location!.pathname !== (typeof window !== "undefined" ? window.location.pathname : "");
  return { busy: navigation.state !== "idle", changing };
}

/** Drives Shopify's own loading bar at the top of the admin for every navigation and save. */
export function AdminLoadingBar() {
  const shopify = useAppBridge();
  const { busy } = useScreenChange();
  useEffect(() => {
    try {
      shopify.loading(busy);
    } catch {
      /* App Bridge not ready yet */
    }
  }, [busy, shopify]);
  return null;
}

/** Placeholder shown instantly while the next screen loads. */
export function ScreenSkeleton() {
  return (
    <SkeletonPage primaryAction>
      <Layout>
        <Layout.Section>
          <BlockStack gap="400">
            <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
              {[0, 1, 2].map((i) => (
                <Card key={i}>
                  <BlockStack gap="300">
                    <SkeletonDisplayText size="small" />
                    <SkeletonBodyText lines={2} />
                  </BlockStack>
                </Card>
              ))}
            </InlineGrid>
            <Card>
              <BlockStack gap="300">
                <SkeletonDisplayText size="small" />
                <SkeletonBodyText lines={4} />
              </BlockStack>
            </Card>
            <Card>
              <SkeletonBodyText lines={3} />
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </SkeletonPage>
  );
}
