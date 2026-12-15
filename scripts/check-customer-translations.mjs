// Lists every tr("…") text in the customer extensions and reports which ones a language file is missing.
// Usage: node scripts/check-customer-translations.mjs            (all languages)
//        node scripts/check-customer-translations.mjs --list     (just print the English keys)
import { readFileSync } from "node:fs";

const files = [
  "extensions/account-pages/src/shared/render.tsx",
  "extensions/account-pages/src/shared/api.ts",
  "extensions/order-actions/src/ActionModal.tsx",
  "extensions/order-actions/src/MenuItem.tsx",
  "extensions/account-delete/src/ProfileBlock.tsx",
];
// Shopify status words shown through tr(humanize(status)) and request kinds
const dynamic = [
  "Unfulfilled", "Fulfilled", "Partially fulfilled", "In progress", "On hold", "Scheduled", "Open", "Pending fulfillment",
  "Restocked", "Request declined", "Confirmed", "Label printed", "Label purchased", "In transit", "Out for delivery",
  "Attempted delivery", "Delivered", "Ready for pickup", "Picked up", "Failure", "Canceled", "Cancelled", "Not delivered",
  "Return", "Exchange", "Support",
  "Wrong size", "Damaged or faulty", "Not as described", "Changed my mind", "Other", "Different size", "Different colour",
  "Question about my order", "Delivery problem", "Product question", "Account help",
  // Account deletion reasons (app/lib/account-deletion.ts)
  "I don't shop here any more", "I have another account", "Privacy concerns", "Too many emails",
];
const keys = new Set(dynamic);
for (const f of files) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/tr\(\s*"((?:[^"\\]|\\.)*)"/g)) keys.add(m[1].replace(/\\"/g, '"'));
}
const sorted = [...keys].sort();
if (process.argv.includes("--list")) {
  for (const k of sorted) console.log(k);
  process.exit(0);
}
let missingTotal = 0;
for (const lang of ["es", "fr", "nl"]) {
  const src = readFileSync(`extensions/account-pages/src/shared/tr-${lang}.ts`, "utf8");
  const missing = sorted.filter((k) => !src.includes(JSON.stringify(k)) && !src.includes(`"${k}"`));
  missingTotal += missing.length;
  console.log(`${lang}: ${sorted.length - missing.length}/${sorted.length}` + (missing.length ? `  missing: ${missing.slice(0, 5).join(" | ")}${missing.length > 5 ? " …" : ""}` : ""));
}
process.exit(missingTotal ? 1 : 0);
