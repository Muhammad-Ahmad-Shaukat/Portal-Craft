// Translations for the customer-facing pages. The English text is the key; tr-es.ts / tr-fr.ts / tr-nl.ts
// give the Spanish, French and Dutch text. The language follows the customer's language in their account.
import type { Api } from "@shopify/ui-extensions/customer-account.page.render";
import { es } from "./tr-es";
import { fr } from "./tr-fr";
import { nl } from "./tr-nl";

const DICTS: Record<"es" | "fr" | "nl", Record<string, string>> = { es, fr, nl };

export type CustomerLang = "en" | "es" | "fr" | "nl";

const sdk = () => (globalThis as unknown as { shopify?: Pick<Api, "localization"> }).shopify;

/** The customer's language (from their account), limited to the ones we support */
export function customerLang(): CustomerLang {
  try {
    const iso = String(sdk()?.localization?.language?.value?.isoCode ?? "en").slice(0, 2).toLowerCase();
    return iso === "es" || iso === "fr" || iso === "nl" ? iso : "en";
  } catch {
    return "en";
  }
}

/** Locale for dates and money, e.g. "es-ES" → used by Intl */
export function customerLocale(): string {
  try {
    return String(sdk()?.localization?.language?.value?.isoCode ?? "en");
  } catch {
    return "en";
  }
}

/** tr("Order {name}", { name: "#1001" }) */
export function tr(en: string, vars?: Record<string, string | number>): string {
  const lang = customerLang();
  const text = lang === "en" ? en : (DICTS[lang][en] ?? en);
  return vars ? text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`)) : text;
}
