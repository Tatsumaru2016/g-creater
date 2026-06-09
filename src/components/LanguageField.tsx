import { useTranslation } from "../hooks/useTranslation";
import type { LocalePreference } from "../i18n/types";

const OPTIONS: { value: LocalePreference; labelKey: "language.auto" | "language.ja" | "language.en" }[] = [
  { value: "auto", labelKey: "language.auto" },
  { value: "ja", labelKey: "language.ja" },
  { value: "en", labelKey: "language.en" },
];

export function LanguageField() {
  const { t, preference, setPreference } = useTranslation();

  return (
    <label className="theme-field">
      <span>{t("language.label")}</span>
      <select
        value={preference}
        onChange={(e) => setPreference(e.target.value as LocalePreference)}
      >
        {OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {t(opt.labelKey)}
          </option>
        ))}
      </select>
    </label>
  );
}
