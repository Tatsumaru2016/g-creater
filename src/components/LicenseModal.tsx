import { useState } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { isValidLicenseKey, normalizeLicenseKey } from "../lib/license";
import { notifyError, notifySuccess } from "../lib/notify";
import { useLicenseStore } from "../store/licenseStore";
import { ModalPortal } from "./ModalPortal";

interface Props {
  open: boolean;
  blocking?: boolean;
  onClose?: () => void;
}

export function LicenseModal({ open, blocking = false, onClose }: Props) {
  const { t } = useTranslation();
  const activate = useLicenseStore((s) => s.activate);
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState("");

  const submit = () => {
    const key = normalizeLicenseKey(draft);
    if (!isValidLicenseKey(key)) {
      setHint(t("license.invalid"));
      notifyError(new Error("errors.licenseInvalid"));
      return;
    }
    activate(key);
    notifySuccess(t("license.activated"));
    setDraft("");
    setHint("");
    onClose?.();
  };

  return (
    <ModalPortal open={open}>
      <div
        className="modal-overlay"
        onClick={blocking ? undefined : onClose}
        role="presentation"
      >
        <div
          className="modal-card modal-card-panel"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="license-title"
        >
          <header className="modal-header">
            <h2 id="license-title">{t("license.title")}</h2>
            {!blocking && onClose && (
              <button
                type="button"
                className="icon-btn ghost"
                onClick={onClose}
                aria-label={t("common.close")}
              >
                ×
              </button>
            )}
          </header>
          <div className="modal-body">
            <p className="modal-lead">{t("license.lead")}</p>
            <label className="modal-field">
              <span>{t("license.keyLabel")}</span>
              <input
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setHint("");
                }}
                placeholder="GCREAT-FULL-XXXX-XXXX"
                autoComplete="off"
              />
            </label>
            {hint && <p className="license-hint-warn">{hint}</p>}
            <p className="export-section-note">{t("license.mockNote")}</p>
          </div>
          <footer className="modal-footer">
            <button type="button" className="btn primary" onClick={submit}>
              {t("license.activate")}
            </button>
          </footer>
        </div>
      </div>
    </ModalPortal>
  );
}
