import { createContext, useContext, useMemo, type ReactNode } from "react";
import { translate, translateValue, type Lang, type Vars } from "./core";

type Ctx = {
  lang: Lang;
  t: (key: string, vars?: Vars) => string;
  tv: <T = unknown>(key: string) => T;
};

const I18nContext = createContext<Ctx>({
  lang: "en",
  t: (k, v) => translate("en", k, v),
  tv: (k) => translateValue("en", k),
});

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo<Ctx>(
    () => ({ lang, t: (k, v) => translate(lang, k, v), tv: (k) => translateValue(lang, k) }),
    [lang],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** const { t, lang } = useT(); t("home.welcome") */
export function useT() {
  return useContext(I18nContext);
}
