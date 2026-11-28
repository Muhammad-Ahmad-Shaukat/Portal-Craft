// Server helpers: which language should an admin request use?
import { normalizeLang, type Lang } from "./core";

/**
 * The merchant's choice in Settings wins. Otherwise follow the Shopify admin language,
 * which Shopify passes as ?locale= when it opens the app.
 */
export function adminLang(request: Request, shopRow?: { language?: string | null } | null): Lang {
  if (shopRow?.language) return normalizeLang(shopRow.language);
  const url = new URL(request.url);
  return normalizeLang(url.searchParams.get("locale") ?? request.headers.get("accept-language"));
}

/** Language for customer-facing API responses (the extension sends X-Lang). */
export function customerLang(request: Request): Lang {
  return normalizeLang(request.headers.get("x-lang") ?? new URL(request.url).searchParams.get("lang"));
}
