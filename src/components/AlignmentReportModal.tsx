import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore } from "../store/editorStore";
import { ModalPortal } from "./ModalPortal";

export function AlignmentReportModal() {
  const { t } = useTranslation();
  const open = useEditorStore((s) => s.alignmentReportOpen);
  const deltas = useEditorStore((s) => s.alignmentReportDeltas);
  const setOpen = useEditorStore((s) => s.setAlignmentReportOpen);
  const alignMisaligned = useEditorStore(
    (s) => s.alignMisalignedFramesToActiveLayer,
  );
  const alignAll = useEditorStore((s) => s.alignAllFramesToActiveLayer);

  if (!open || !deltas?.length) return null;

  const misaligned = deltas.filter(
    (d) => d.frameIndex > 0 && d.hasContent && (d.dx !== 0 || d.dy !== 0),
  );

  const onClose = () => setOpen(false);

  return (
    <ModalPortal open={open}>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel alignment-report-modal"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="alignment-report-title"
        >
          <header className="modal-header">
            <h2 id="alignment-report-title">{t("timeline.alignReportTitle")}</h2>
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
            <p className="alignment-report-lead">{t("timeline.alignReportModalLead")}</p>
            <table className="alignment-report-table">
              <thead>
                <tr>
                  <th>{t("timeline.alignColFrame")}</th>
                  <th>{t("timeline.alignColName")}</th>
                  <th>{t("timeline.alignColDelta")}</th>
                  <th>{t("timeline.alignColStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {deltas.map((d) => {
                  let status = t("timeline.alignStatusOk");
                  if (d.frameIndex === 0) status = t("timeline.alignStatusRef");
                  else if (!d.hasContent) status = t("timeline.alignStatusEmpty");
                  else if (d.dx !== 0 || d.dy !== 0) {
                    status = t("timeline.alignStatusShift");
                  }
                  return (
                    <tr
                      key={d.frameIndex}
                      className={
                        d.dx !== 0 || d.dy !== 0 ? "alignment-row-warn" : ""
                      }
                    >
                      <td>{String(d.frameIndex + 1).padStart(2, "0")}</td>
                      <td>{d.frameName}</td>
                      <td>
                        {d.frameIndex === 0 || !d.hasContent
                          ? "—"
                          : `Δx ${d.dx}, Δy ${d.dy}`}
                      </td>
                      <td>{status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="alignment-report-actions">
              <button
                type="button"
                className="btn"
                disabled={misaligned.length === 0}
                onClick={() => {
                  alignMisaligned();
                }}
              >
                {t("timeline.alignMisalignedOnly", { count: misaligned.length })}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  alignAll();
                  onClose();
                }}
              >
                {t("timeline.alignAll")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
