import { useEffect, useRef } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { buildTilePreviewPixels } from "../lib/tileSeam";
import { useEditorStore } from "../store/editorStore";
import { ModalPortal } from "./ModalPortal";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function TilePreviewModal({ open, onClose }: Props) {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const canvasRevision = useEditorStore((s) => s.canvasRevision);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { frames, currentFrameIndex, width, height } = project;
  const frame = frames[currentFrameIndex];

  useEffect(() => {
    if (!open || !frame) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { pixels, outW, outH } = buildTilePreviewPixels(frame, width, height);
    const max = 360;
    const scale = Math.min(max / outW, max / outH, 8);
    const sw = Math.max(1, Math.floor(outW * scale));
    const sh = Math.max(1, Math.floor(outH * scale));
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(outW, outH);
    img.data.set(pixels);
    const full = document.createElement("canvas");
    full.width = outW;
    full.height = outH;
    full.getContext("2d")!.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.drawImage(full, 0, 0, outW, outH, 0, 0, sw, sh);
    ctx.strokeStyle = "rgba(124, 250, 192, 0.85)";
    ctx.lineWidth = Math.max(1, scale);
    ctx.strokeRect(
      width * scale + 0.5,
      height * scale + 0.5,
      width * scale - 1,
      height * scale - 1,
    );
  }, [open, frame, width, height, canvasRevision]);

  if (!open) return null;

  return (
    <ModalPortal open={open}>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel tile-preview-modal"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="tile-preview-title"
        >
          <header className="modal-header">
            <h2 id="tile-preview-title">{t("tile.previewTitle")}</h2>
            <button
              type="button"
              className="icon-btn ghost"
              onClick={onClose}
              aria-label={t("common.close")}
            >
              ×
            </button>
          </header>
          <div className="modal-body tile-preview-body">
            <p className="export-section-note">{t("tile.previewDesc")}</p>
            <canvas ref={canvasRef} className="tile-preview-canvas" />
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
