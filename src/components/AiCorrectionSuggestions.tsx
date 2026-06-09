import { useTranslation } from "../hooks/useTranslation";
import { useAiCorrectionSuggestions } from "../hooks/useAiCorrectionSuggestions";
import type { TranslationKey } from "../i18n/types";
import type { AiCorrectionId } from "../lib/aiCorrections/types";
import { useAiCorrectionStore } from "../store/aiCorrectionStore";
import { useEditorStore } from "../store/editorStore";

function suggestionMessageKey(id: AiCorrectionId): TranslationKey {
  return `aiCorrection.suggestions.${id}` as TranslationKey;
}

function suggestionTitleKey(id: AiCorrectionId): TranslationKey {
  return `aiCorrection.items.${id}.title` as TranslationKey;
}

export function AiCorrectionSuggestions() {
  const { t } = useTranslation();
  const enabled = useAiCorrectionStore((s) => s.enabled);
  const { suggestions, dismiss } = useAiCorrectionSuggestions();
  const applyAiCorrection = useEditorStore((s) => s.applyAiCorrection);

  if (!enabled || suggestions.length === 0) return null;

  return (
    <div
      className="ai-correction-suggestions"
      role="region"
      aria-label={t("aiCorrection.suggestions.aria")}
    >
      {suggestions.map((s) => (
        <div key={s.id} className="ai-correction-bubble">
          <p className="ai-correction-bubble-text">
            <strong>{t(suggestionTitleKey(s.id))}</strong>
            <span>{t(suggestionMessageKey(s.id), { count: s.count })}</span>
          </p>
          <div className="ai-correction-bubble-actions">
            <button
              type="button"
              className="ai-correction-bubble-apply"
              onClick={() => {
                applyAiCorrection(s.id);
                dismiss(s.id);
              }}
            >
              {t("aiCorrection.suggestions.apply")}
            </button>
            <button
              type="button"
              className="ai-correction-bubble-dismiss"
              onClick={() => dismiss(s.id)}
              aria-label={t("aiCorrection.suggestions.dismiss")}
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
