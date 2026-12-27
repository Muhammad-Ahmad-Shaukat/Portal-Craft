import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/node";
import type { ShouldRevalidateFunction } from "@remix-run/react";
import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import appStyles from "../styles/app.css?url";

import { authenticate } from "../shopify.server";
import { getShop, syncPlanThrottled } from "../models/shop.server";
import prisma from "../db.server";
import { AdminLoadingBar, ScreenSkeleton, useScreenChange } from "../components/RouteLoading";
import { adminLang } from "../i18n/server";
import { I18nProvider, useT } from "../i18n/react";
import { dictFor } from "../i18n/core";
import { polarisTranslations } from "../i18n/polaris.server";

export const links = () => [
  // Speed: open connections to Shopify's CDN early (App Bridge script, fonts, images)
  { rel: "preconnect", href: "https://cdn.shopify.com" },
  { rel: "dns-prefetch", href: "https://cdn.shopify.com" },
  { rel: "stylesheet", href: polarisStyles },
  { rel: "stylesheet", href: appStyles },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  // Keep the plan in sync with Shopify Managed Pricing on every admin visit
  // The plan check is throttled (at most every 10 min); plan changes also arrive via webhook
  const [, shopRow] = await Promise.all([syncPlanThrottled(admin, session.shop), getShop(session.shop)]);
  const lang = adminLang(request, shopRow);
  // First visit: remember the Shopify admin language so every screen (and server message) agrees.
  // The merchant can change it any time in Settings › Language.
  if (!shopRow.language) {
    await prisma.shop.update({ where: { shop: session.shop }, data: { language: lang } }).catch(() => undefined);
  }
  // Only the merchant's language is sent to the browser (app text + Polaris text)
  return { apiKey: process.env.SHOPIFY_API_KEY || "", lang, messages: dictFor(lang), polaris: polarisTranslations(lang) };
};

// Speed: the plan sync (a Shopify API call) only runs when the app first opens,
// not again after every save or screen change. Plan changes also arrive via webhook.
// The one exception: changing the language reloads this so every screen switches at once.
export const shouldRevalidate: ShouldRevalidateFunction = ({ formAction }) => Boolean(formAction?.startsWith("/app/language"));

function Screen() {
  const { changing } = useScreenChange();
  return changing ? <ScreenSkeleton /> : <Outlet />;
}

function Nav() {
  const { t } = useT();
  return (
    <NavMenu>
      <Link to="/app" rel="home">
        {t("nav.home")}
      </Link>
      <Link to="/app/pages">{t("nav.pages")}</Link>
      <Link to="/app/deals">{t("nav.deals")}</Link>
      <Link to="/app/requests">{t("nav.requests")}</Link>
      <Link to="/app/profile-fields">{t("nav.profileFields")}</Link>
      <Link to="/app/account-deletion">{t("nav.accountDeletion")}</Link>
      <Link to="/app/invoices">{t("nav.invoices")}</Link>
      <Link to="/app/webhooks">{t("nav.webhooks")}</Link>
      <Link to="/app/settings">{t("nav.settings")}</Link>
      <Link to="/app/plans">{t("nav.plans")}</Link>
      <Link to="/app/help">{t("nav.help")}</Link>
    </NavMenu>
  );
}

export default function App() {
  const { apiKey, lang, messages, polaris } = useLoaderData<typeof loader>();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey} i18n={polaris as any}>
      <I18nProvider lang={lang} messages={messages}>
        <Nav />
        <AdminLoadingBar />
        <Screen />
      </I18nProvider>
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
