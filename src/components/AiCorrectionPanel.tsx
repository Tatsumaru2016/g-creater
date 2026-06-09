import { useRef } from "react";
import { AI_CORRECTION_ORDER } from "../lib/aiCorrections/types";
import type { AiCorrectionId } from "../lib/aiCorrections/types";
import { FLOAT_PANEL_DRAG_IGNORE } from "../lib/floatPanelDrag";
import { floatPanelDefaults } from "../lib/floatPanelLayout";
import { useTranslation } from "../hooks/useTranslation";
import type { TranslationKey } from "../i18n/types";
import { usePanelDrag } from "../hooks/usePanelDrag";
import { FloatPanelDragHeader } from "./FloatPanelDragHeader";
import { useAiCorrectionStore } from "../store/aiCorrectionStore";
import { useEditorStore } from "../store/editorStore";
import { AiCorrectionIcon } from "./AiCorrectionIcon";

function correctionTitleKey(id: AiCorrectionId): TranslationKey {
  return `aiCorrection.items.${id}.title` as TranslationKey;
}

function correctionDescKey(id: AiCorrectionId): TranslationKey {
  return `aiCorrection.items.${id}.desc` as TranslationKey;
}

export function AiCorrectionToggle({
  className = "",
}: {
  className?: string;
}) {
  const { t } = useTranslation();
  const enabled = useAiCorrectionStore((s) => s.enabled);
  const setEnabled = useAiCorrectionStore((s) => s.setEnabled);

  return (
    <button
      type="button"
      className={`topbar-text-btn topbar-text-btn-ai${enabled ? " active" : ""} ${className}`.trim()}
      title={t("aiCorrection.toggleTitle")}
      aria-pressed={enabled}
      onClick={() => setEnabled(!enabled)}
    >
      {t("aiCorrection.toggle")}
    </button>
  );
}

export function AiCorrectionPanel() {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const position = useEditorStore((s) => s.aiCorrectionPanelPosition);
  const setAiCorrectionPanelPosition = useEditorStore(
    (s) => s.setAiCorrectionPanelPosition,
  );
  const resetAiCorrectionPanelPosition = useEditorStore(
    (s) => s.resetAiCorrectionPanelPosition,
  );
  const enabled = useAiCorrectionStore((s) => s.enabled);
  const setEnabled = useAiCorrectionStore((s) => s.setEnabled);
  const applyAiCorrection = useEditorStore((s) => s.applyAiCorrection);
  const aiCorrectionPreview = useEditorStore((s) => s.aiCorrectionPreview);

  const { positionStyle, onCaptionPointerDown } = usePanelDrag(
    panelRef,
    {
      position,
      setPosition: setAiCorrectionPanelPosition,
      resetPosition: resetAiCorrectionPanelPosition,
    },
    floatPanelDefaults.aiCorrection(),
    { ignoreSelector: FLOAT_PANEL_DRAG_IGNORE },
  );

  return (
    <div
      ref={panelRef}
      className={`ai-correction-panel canvas-float-panel${enabled ? "" : " is-collapsed"}`}
      style={positionStyle}
      data-float-panel="aiCorrection"
      aria-label={t("aiCorrection.aria")}
    >
      <FloatPanelDragHeader
        className="ai-correction-header"
        title={
          <span className="ai-correction-title">
            <AiCorrectionIcon enabled={enabled} className="ai-correction-icon-panel" />
            {t("aiCorrection.title")}
          </span>
        }
        onPointerDown={onCaptionPointerDown}
        actions={
          <label className="ai-correction-master-toggle" title={t("aiCorrection.toggleTitle")}>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>{enabled ? t("aiCorrection.on") : t("aiCorrection.off")}</span>
          </label>
        }
      />

      {enabled && (
        <div className="ai-correction-body">
          <p className="ai-correction-lead">{t("aiCorrection.lead")}</p>
          <ul className="ai-correction-list">
            {AI_CORRECTION_ORDER.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  className="ai-correction-item-btn"
                  onClick={() => applyAiCorrection(id)}
                  title={t(correctionDescKey(id))}
                >
                  <span className="ai-correction-item-title">
                    {t(correctionTitleKey(id))}
                  </span>
                  <span className="ai-correction-item-desc">
                    {t(correctionDescKey(id))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {aiCorrectionPreview ? (
            <p className="ai-correction-preview-hint">
              {t("aiCorrection.previewHint")}
            </p>
          ) : null}
          <p className="ai-correction-undo-hint">{t("aiCorrection.undoHint")}</p>
        </div>
      )}
    </div>
  );
}
