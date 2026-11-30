// Translation helpers with ALL dictionaries (server side, scripts). The browser uses lang.ts +
// the one dictionary the server sends, so it never downloads the other languages.
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { nl } from "./nl";
import "./catalog"; // registers translated block & template text
import { translateIn, valueIn, type Lang, type Vars } from "./lang";

export { LANGS, LANG_LABELS, normalizeLang, type Lang, type Vars } from "./lang";

/** Same shape as the English dictionary, but any text allowed (used to type-check the other languages) */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : T extends object
      ? { readonly [K in keyof T]: Widen<T[K]> }
      : T;
export type Dict = Widen<typeof en>;

const DICTS: Record<Lang, Dict> = { en, es, fr, nl };

export function dictFor(lang: Lang): Dict {
  return DICTS[lang] ?? en;
}

/** t("pages.title", { count: 2 }) — "{count}" placeholders are replaced. Falls back to English, then to the key. */
export function translate(lang: Lang, key: string, vars?: Vars): string {
  return translateIn(dictFor(lang), en, key, vars);
}

/** Non-string values (lists, objects) from the dictionary, e.g. plan feature lists or template content */
export function translateValue<T = unknown>(lang: Lang, key: string): T {
  return valueIn<T>(dictFor(lang), en, key);
}

export type T = (key: string, vars?: Vars) => string;
export const makeT = (lang: Lang): T => (key, vars) => translate(lang, key, vars);
