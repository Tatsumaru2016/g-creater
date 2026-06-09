import { useState } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { generateOpenAiImage } from "../lib/aiGenerate";
import { notifyError, notifySuccess } from "../lib/notify";
import { useAiGenerateStore } from "../store/aiGenerateStore";
import { useEditorStore } from "../store/editorStore";
import { ModalPortal } from "./ModalPortal";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AiGenerateModal({ open, onClose }: Props) {
  const { t } = useTranslation();
  const apiKey = useAiGenerateStore((s) => s.apiKey);
  const setApiKey = useAiGenerateStore((s) => s.setApiKey);
  const lastPrompt = useAiGenerateStore((s) => s.lastPrompt);
  const setLastPrompt = useAiGenerateStore((s) => s.setLastPrompt);
  const imageSize = useAiGenerateStore((s) => s.imageSize);
  const setImageSize = useAiGenerateStore((s) => s.setImageSize);
  const importGeneratedImage = useEditorStore((s) => s.importGeneratedImage);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const blob = await generateOpenAiImage(apiKey, lastPrompt, imageSize);
      await importGeneratedImage(blob);
      notifySuccess(t("aiGenerate.done"));
      onClose();
    } catch (err) {
      notifyError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalPortal open={open}>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="ai-generate-title"
        >
          <header className="modal-header">
            <h2 id="ai-generate-title">{t("aiGenerate.title")}</h2>
            <button
              type="button"
              className="icon-btn ghost"
              onClick={onClose}
              aria-label={t("common.close")}
            >
              ×
            </button>
          </header>
          <div className="modal-body">
            <p className="modal-lead">{t("aiGenerate.lead")}</p>
            <label className="modal-field">
              <span>{t("aiGenerate.apiKey")}</span>
              <input
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-…"
              />
            </label>
            <label className="modal-field">
              <span>{t("aiGenerate.prompt")}</span>
              <textarea
                rows={3}
                value={lastPrompt}
                onChange={(e) => setLastPrompt(e.target.value)}
                placeholder={t("aiGenerate.promptPlaceholder")}
              />
            </label>
            <label className="modal-field">
              <span>{t("aiGenerate.size")}</span>
              <select
                value={imageSize}
                onChange={(e) =>
                  setImageSize(e.target.value as "256x256" | "512x512")
                }
              >
                <option value="256x256">256×256</option>
                <option value="512x512">512×512</option>
              </select>
            </label>
            <p className="export-section-note">{t("aiGenerate.note")}</p>
          </div>
          <footer className="modal-footer">
            <button type="button" className="btn ghost" onClick={onClose}>
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={busy}
              onClick={() => void run()}
            >
              {busy ? t("aiGenerate.working") : t("aiGenerate.submit")}
            </button>
          </footer>
        </div>
      </div>
    </ModalPortal>
  );
}
