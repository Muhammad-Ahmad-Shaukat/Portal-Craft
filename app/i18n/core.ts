// Tiny translation helper shared by server and admin UI.
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { nl } from "./nl";
import "./catalog"; // registers translated block & template text

export const LANGS = ["en", "es", "fr", "nl"] as const;
export type Lang = (typeof LANGS)[number];

/** Shown in the language dropdown, each in its own language */
export const LANG_LABELS: Record<Lang, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  nl: "Nederlands",
};

/** "es-ES", "fr", "NL" … → a supported language, falling back to English */
export function normalizeLang(input?: string | null): Lang {
  const l = String(input ?? "").slice(0, 2).toLowerCase();
  return (LANGS as readonly string[]).includes(l) ? (l as Lang) : "en";
}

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

function lookup(dict: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as any)[k] : undefined), dict);
}

export type Vars = Record<string, string | number>;

/** t("pages.title", { count: 2 }) — "{count}" placeholders are replaced. Falls back to English, then to the key. */
export function translate(lang: Lang, key: string, vars?: Vars): string {
  let s = lookup(dictFor(lang), key);
  if (typeof s !== "string") s = lookup(en, key);
  if (typeof s !== "string") return key;
  return vars ? (s as string).replace(/\{(\w+)\}/g, (_, v) => (v in vars ? String(vars[v]) : `{${v}}`)) : (s as string);
}

/** Non-string values (lists, objects) from the dictionary, e.g. plan feature lists or template content */
export function translateValue<T = unknown>(lang: Lang, key: string): T {
  const v = lookup(dictFor(lang), key);
  return (v === undefined ? lookup(en, key) : v) as T;
}

export type T = (key: string, vars?: Vars) => string;
export const makeT = (lang: Lang): T => (key, vars) => translate(lang, key, vars);
