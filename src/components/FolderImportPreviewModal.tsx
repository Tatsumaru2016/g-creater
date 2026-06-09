import { useTranslation } from "../hooks/useTranslation";
import type { FolderImportPreview } from "../lib/folderImport";
import { ModalPortal } from "./ModalPortal";

interface Props {
  open: boolean;
  preview: FolderImportPreview | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function FolderImportPreviewModal({
  open,
  preview,
  busy,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  if (!open || !preview) return null;

  const { entries, skippedDeep, skippedNonImage, truncated } = preview;

  return (
    <ModalPortal open={open}>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel folder-import-preview-modal"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="folder-import-preview-title"
        >
          <header className="modal-header">
            <h2 id="folder-import-preview-title">
              {t("timeline.folderPreviewTitle")}
            </h2>
            <button
              type="button"
              className="icon-btn ghost"
              onClick={onClose}
              aria-label={t("common.close")}
            >
              ×
            </button>
          </header>
          <div className="modal-body folder-import-preview-body">
            <p className="folder-import-preview-lead">
              {t("timeline.folderPreviewLead", { count: entries.length })}
            </p>
            {(skippedDeep > 0 || skippedNonImage > 0 || truncated > 0) && (
              <ul className="folder-import-preview-notes">
                {truncated > 0 && (
                  <li>{t("timeline.folderTruncated", { n: truncated })}</li>
                )}
                {skippedDeep > 0 && (
                  <li>
                    {t("timeline.folderSkippedDeep", { n: skippedDeep })}
                  </li>
                )}
                {skippedNonImage > 0 && (
                  <li>
                    {t("timeline.folderSkippedNonImage", { n: skippedNonImage })}
                  </li>
                )}
              </ul>
            )}
            <div className="folder-import-preview-table-wrap">
              <table className="folder-import-preview-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t("timeline.folderPreviewFile")}</th>
                    <th>{t("timeline.frameTag")}</th>
                    <th>{t("timeline.folderPreviewSource")}</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e, i) => (
                    <tr key={`${e.file.name}-${i}`}>
                      <td>{String(i + 1).padStart(2, "0")}</td>
                      <td>{e.displayName}</td>
                      <td>{e.tag}</td>
                      <td>
                        {e.tagSource === "folder"
                          ? t("timeline.folderPreviewSourceFolder")
                          : e.tagSource === "filename"
                            ? t("timeline.folderPreviewSourceFile")
                            : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="folder-import-preview-actions">
              <button type="button" className="btn ghost" onClick={onClose}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={busy || entries.length === 0}
                onClick={onConfirm}
              >
                {t("timeline.folderPreviewImport", { count: entries.length })}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
