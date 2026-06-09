import type { Locale } from "./types";

/** Supported UI locales (extend when adding translations). */
export function normalizeLocale(tag: string): Locale | null {
  const lower = tag.toLowerCase();
  if (lower.startsWith("ja")) return "ja";
  if (lower.startsWith("en")) return "en";
  return null;
}

export function detectBrowserLocale(): Locale {
  if (typeof navigator === "undefined") return "en";

  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];

  for (const tag of languages) {
    const locale = normalizeLocale(tag);
    if (locale) return locale;
  }

  return "en";
}
