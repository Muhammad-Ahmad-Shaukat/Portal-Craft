import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/node";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";

import { authenticate } from "../shopify.server";
import { syncPlan } from "../models/shop.server";
import { AdminLoadingBar, ScreenSkeleton, useScreenChange } from "../components/RouteLoading";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  // Keep the plan in sync with Shopify Managed Pricing on every admin visit
  await syncPlan(admin, session.shop);
  return { apiKey: process.env.SHOPIFY_API_KEY || "" };
};

// Speed: the plan sync (a Shopify API call) only runs when the app first opens,
// not again after every save or screen change. Plan changes also arrive via webhook.
export const shouldRevalidate: ShouldRevalidateFunction = () => false;

function Screen() {
  const { changing } = useScreenChange();
  return changing ? <ScreenSkeleton /> : <Outlet />;
}

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      <NavMenu>
        <Link to="/app" rel="home">
          Home
        </Link>
        <Link to="/app/pages">Account pages</Link>
        <Link to="/app/deals">Special deals</Link>
        <Link to="/app/requests">Customer requests</Link>
        <Link to="/app/settings">Settings</Link>
        <Link to="/app/plans">Plans</Link>
        <Link to="/app/help">User guide</Link>
      </NavMenu>
      <AdminLoadingBar />
      <Screen />
    </AppProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
