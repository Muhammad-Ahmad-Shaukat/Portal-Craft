import type { Api } from "@shopify/ui-extensions/customer-account.page.render";
import { APP_URL } from "./config";

// Every customer account extension exposes the same session token API on the global `shopify` object
const sdk = () => (globalThis as unknown as { shopify: Pick<Api, "sessionToken"> }).shopify;

/** Calls the app backend with the customer's session token. */
export async function api<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await sdk().sessionToken.get();
  const res = await fetch(`${APP_URL}${path}`, {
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
  if (!res.ok) throw new Error(data?.error || "Something went wrong. Please try again.");
  return data as T;
}

export function money(m?: { amount: string; currencyCode: string } | null) {
  if (!m) return "";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: m.currencyCode }).format(Number(m.amount));
  } catch {
    return `${m.amount} ${m.currencyCode}`;
  }
}

export function niceDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
}

export function humanize(status?: string | null) {
  if (!status) return "";
  const s = status.replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
