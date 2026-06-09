import { en } from "./messages/en";
import { ja } from "./messages/ja";
import type { Locale, Messages, TranslationKey } from "./types";

const catalogs: Record<Locale, Messages> = { ja, en };

export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let value: unknown = catalogs[locale];
  for (const part of key.split(".")) {
    if (value && typeof value === "object" && part in value) {
      value = (value as Record<string, unknown>)[part];
    } else {
      value = undefined;
      break;
    }
  }

  if (typeof value !== "string") {
    if (locale !== "en") {
      return translate("en", key, params);
    }
    return key;
  }

  if (!params) return value;

  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    const v = params[name];
    return v === undefined ? "" : String(v);
  });
}
