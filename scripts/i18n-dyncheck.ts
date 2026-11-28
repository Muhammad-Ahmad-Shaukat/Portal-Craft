// Keys built from variables (status names, plan ids…) must exist in every language.
import { translateValue, LANGS } from "../app/i18n/core";
const keys = [
  ...["noPermission", "failed"].map((k) => `menu.errors.${k}`),
  ...["active", "expired", "scheduled"].map((k) => `deals.discountStatus.${k}`),
  ...["start", "pages", "blocks", "deals", "orders", "wishlist", "requests", "plans", "faq"].map((k) => `help.sections.${k}`),
  ...["free", "advanced", "pro"].map((k) => `plans.defs.${k}.tagline`),
  ...["return", "exchange", "support"].map((k) => `requests.kind.${k}`),
  ...["return", "exchange", "support", "other"].map((k) => `requests.emailSubject.${k}`),
  ...["open", "in_progress", "resolved", "all"].map((k) => `requests.status.${k}`),
];
let bad = 0;
for (const l of LANGS) for (const k of keys) if (typeof translateValue(l, k) !== "string") { bad++; console.log(`${l} missing ${k}`); }
console.log(bad ? `${bad} missing` : `all ${keys.length} dynamic keys exist in ${LANGS.length} languages`);
