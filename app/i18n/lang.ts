// Lightweight language helpers with NO dictionaries, so the browser only downloads
// the merchant's own language (sent by the server). core.ts adds the dictionaries.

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

export type Vars = Record<string, string | number>;

export function lookup(dict: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as any)[k] : undefined), dict);
}

export function interpolate(s: string, vars?: Vars): string {
  return vars ? s.replace(/\{(\w+)\}/g, (_, v) => (v in vars ? String(vars[v]) : `{${v}}`)) : s;
}

/** Look up a text in `dict`, falling back to `fallback` (English), then to the key itself */
export function translateIn(dict: unknown, fallback: unknown, key: string, vars?: Vars): string {
  let s = lookup(dict, key);
  if (typeof s !== "string") s = lookup(fallback, key);
  if (typeof s !== "string") return key;
  return interpolate(s as string, vars);
}

export function valueIn<T = unknown>(dict: unknown, fallback: unknown, key: string): T {
  const v = lookup(dict, key);
  return (v === undefined ? lookup(fallback, key) : v) as T;
}
