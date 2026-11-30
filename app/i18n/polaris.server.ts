// Polaris (Shopify's UI kit) translations. Loaded on the server so the browser only receives one language.
import polarisEn from "@shopify/polaris/locales/en.json";
import polarisEs from "@shopify/polaris/locales/es.json";
import polarisFr from "@shopify/polaris/locales/fr.json";
import polarisNl from "@shopify/polaris/locales/nl.json";
import type { Lang } from "./lang";

const POLARIS: Record<Lang, unknown> = { en: polarisEn, es: polarisEs, fr: polarisFr, nl: polarisNl };

export function polarisTranslations(lang: Lang) {
  return POLARIS[lang] ?? polarisEn;
}
