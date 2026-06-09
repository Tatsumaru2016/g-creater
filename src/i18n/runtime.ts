import { useLocaleStore } from "../store/localeStore";
import { detectBrowserLocale } from "./detect";
import { translate } from "./translate";
import type { Locale, LocalePreference, TranslationKey } from "./types";

export function resolveLocale(preference: LocalePreference): Locale {
  return preference === "auto" ? detectBrowserLocale() : preference;
}

export function t(
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const preference = useLocaleStore.getState().preference;
  return translate(resolveLocale(preference), key, params);
}

export function translateError(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message;
    if (msg.startsWith("errors.")) {
      return t(msg as TranslationKey);
    }
    return msg;
  }
  return t("errors.unknown");
}
