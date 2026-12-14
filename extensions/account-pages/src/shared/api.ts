import type { Api } from "@shopify/ui-extensions/customer-account.page.render";
import { APP_URL } from "./config";
import { customerLang, customerLocale, tr } from "./i18n";

// Every customer account extension exposes the same session token API on the global `shopify` object
const sdk = () => (globalThis as unknown as { shopify: Pick<Api, "sessionToken"> }).shopify;

/** Calls the app backend with the customer's session token (and language, so server messages match). */
export async function api<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await sdk().sessionToken.get();
  // Sent as a query parameter (not a header) so no extra CORS permission is needed
  const sep = path.includes("?") ? "&" : "?";
  const res = await fetch(`${APP_URL}${path}${sep}lang=${customerLang()}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok) {
    // Keep the full reply (e.g. per-field errors) for forms that need it
    throw Object.assign(new Error(data?.error || tr("Something went wrong. Please try again.")), { data });
  }
  return data as T;
}

export function money(m?: { amount: string; currencyCode: string } | null) {
  if (!m) return "";
  try {
    return new Intl.NumberFormat(customerLocale(), { style: "currency", currency: m.currencyCode }).format(Number(m.amount));
  } catch {
    return `${m.amount} ${m.currencyCode}`;
  }
}

export function niceDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(customerLocale(), { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
}

export function humanize(status?: string | null) {
  if (!status) return "";
  const s = status.replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
