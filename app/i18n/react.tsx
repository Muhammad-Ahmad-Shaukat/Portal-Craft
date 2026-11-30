import { createContext, useContext, useMemo, type ReactNode } from "react";
import { en } from "./en";
import { translateIn, valueIn, type Lang, type Vars } from "./lang";
import "./catalog"; // translated block & template text, used by the page editor

type Ctx = {
  lang: Lang;
  t: (key: string, vars?: Vars) => string;
  tv: <T = unknown>(key: string) => T;
};

const I18nContext = createContext<Ctx>({
  lang: "en",
  t: (k, v) => translateIn(en, en, k, v),
  tv: (k) => valueIn(en, en, k),
});

/**
 * `messages` is the merchant's dictionary, sent by the server (app.tsx loader), so the browser
 * doesn't download the other languages. English is the fallback for anything missing.
 */
export function I18nProvider({ lang, messages, children }: { lang: Lang; messages?: unknown; children: ReactNode }) {
  const value = useMemo<Ctx>(() => {
    const dict = messages ?? en;
    return { lang, t: (k, v) => translateIn(dict, en, k, v), tv: (k) => valueIn(dict, en, k) };
  }, [lang, messages]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** const { t, lang } = useT(); t("home.welcome") */
export function useT() {
  return useContext(I18nContext);
}
