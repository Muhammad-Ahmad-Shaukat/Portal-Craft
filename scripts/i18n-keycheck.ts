// Every literal t("…") / tv("…") key used in the app must exist in the English dictionary.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { translateValue } from "../app/i18n/core";

const files: string[] = [];
const walk = (d: string) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) { if (f !== "i18n" && f !== "types") walk(p); }
    else if (/\.(tsx?|ts)$/.test(f)) files.push(p);
  }
};
walk("app");
const missing: string[] = [];
let count = 0;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/\b(?:t|tv)\(\s*"([a-zA-Z][\w.]*\.[\w.]+)"/g)) {
    count++;
    if (translateValue("en", m[1]) === undefined) missing.push(`${f}: ${m[1]}`);
  }
}
console.log(`checked ${count} keys in ${files.length} files`);
if (missing.length) { console.log("MISSING:\n" + missing.join("\n")); process.exit(1); }
console.log("all keys exist");
