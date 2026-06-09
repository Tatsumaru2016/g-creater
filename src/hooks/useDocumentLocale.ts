import { useEffect } from "react";
import { resolveLocale } from "../i18n/runtime";
import { useLocaleStore } from "../store/localeStore";

export function useDocumentLocale() {
  const preference = useLocaleStore((s) => s.preference);

  useEffect(() => {
    const locale = resolveLocale(preference);
    document.documentElement.lang = locale;
    document.title =
      locale === "ja"
        ? "G.creater — ピクセルアートエディタ"
        : "G.creater — Pixel Art Editor";
  }, [preference]);
}
