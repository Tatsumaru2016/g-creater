import { useCallback } from "react";
import { resolveLocale } from "../i18n/runtime";
import { translate } from "../i18n/translate";
import { useLocaleStore } from "../store/localeStore";
import type { LocalePreference, TranslationKey } from "../i18n/types";

export function useTranslation() {
  const preference = useLocaleStore((s) => s.preference);
  const setPreference = useLocaleStore((s) => s.setPreference);
  const locale = resolveLocale(preference);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(locale, key, params),
    [locale],
  );

  return { t, locale, preference, setPreference };
}
