import { useEffect, useRef } from "react";
import { useFetcher } from "@remix-run/react";
import { Select } from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { LANGS, LANG_LABELS, translate, type Lang } from "../i18n/core";
import { useT } from "../i18n/react";

/** Language dropdown. Saves per store; every screen switches right away. */
export function LanguagePicker({ labelHidden = false }: { labelHidden?: boolean }) {
  const { t, lang } = useT();
  const shopify = useAppBridge();
  const fetcher = useFetcher<{ ok?: boolean; language?: string }>({ key: "language" });
  const handled = useRef<unknown>(null);
  const pending = fetcher.formData?.get("language");
  const value = String(pending ?? lang);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data?.ok || handled.current === fetcher.data) return;
    handled.current = fetcher.data;
    // Confirm in the newly chosen language
    shopify.toast.show(translate((fetcher.data.language || lang) as Lang, "common.languageSaved"));
  }, [fetcher.state, fetcher.data, shopify, lang]);

  return (
    <Select
      label={t("common.language")}
      labelHidden={labelHidden}
      options={LANGS.map((l) => ({ label: LANG_LABELS[l], value: l }))}
      value={value}
      disabled={fetcher.state !== "idle"}
      onChange={(language) => fetcher.submit({ language }, { method: "post", action: "/app/language" })}
    />
  );
}
