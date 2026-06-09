import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { compositeFrame } from "../lib/composite";
import {
  countDifferentPixels,
  diffHighlightPixels,
} from "../lib/frameCompare";
import { useEditorStore } from "../store/editorStore";
import { ModalPortal } from "./ModalPortal";

interface Props {
  open: boolean;
  onClose: () => void;
  initialA?: number;
  initialB?: number;
}

function PreviewCanvas({
  pixels,
  width,
  height,
  label,
}: {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  label: string;
}) {
  const max = 160;
  const scale = Math.min(max / width, max / height);
  const sw = Math.max(1, Math.floor(width * scale));
  const sh = Math.max(1, Math.floor(height * scale));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const thumb = ctx.createImageData(sw, sh);
    const td = thumb.data;
    for (let y = 0; y < sh; y++) {
      const sy = Math.min(height - 1, Math.floor((y * height) / sh));
      for (let x = 0; x < sw; x++) {
        const sx = Math.min(width - 1, Math.floor((x * width) / sw));
        const si = (sy * width + sx) * 4;
        const di = (y * sw + x) * 4;
        td[di] = pixels[si];
        td[di + 1] = pixels[si + 1];
        td[di + 2] = pixels[si + 2];
        td[di + 3] = pixels[si + 3];
      }
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.putImageData(thumb, 0, 0);
  }, [pixels, width, height, sw, sh]);

  return (
    <figure className="frame-compare-figure">
      <figcaption>{label}</figcaption>
      <canvas
        ref={canvasRef}
        className="frame-compare-canvas"
        width={sw}
        height={sh}
        style={{ width: sw, height: sh }}
      />
    </figure>
  );
}

export function FrameCompareModal({
  open,
  onClose,
  initialA,
  initialB,
}: Props) {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const { frames, width, height, currentFrameIndex } = project;
  const frameCount = frames.length;

  const [indexA, setIndexA] = useState(0);
  const [indexB, setIndexB] = useState(0);

  useEffect(() => {
    if (!open) return;
    const a = initialA ?? Math.max(0, currentFrameIndex - 1);
    const b = initialB ?? currentFrameIndex;
    setIndexA(Math.min(a, frameCount - 1));
    setIndexB(Math.min(b, frameCount - 1));
  }, [open, initialA, initialB, currentFrameIndex, frameCount]);

  const compA = useMemo(
    () => compositeFrame(frames[indexA], width, height),
    [frames, indexA, width, height],
  );
  const compB = useMemo(
    () => compositeFrame(frames[indexB], width, height),
    [frames, indexB, width, height],
  );
  const diff = useMemo(
    () => diffHighlightPixels(compA, compB, width, height),
    [compA, compB, width, height],
  );
  const diffCount = useMemo(
    () => countDifferentPixels(compA, compB),
    [compA, compB],
  );

  if (!open || frameCount < 2) return null;

  return (
    <ModalPortal open={open}>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel frame-compare-modal"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="frame-compare-title"
        >
          <header className="modal-header">
            <h2 id="frame-compare-title">{t("timeline.compareTitle")}</h2>
            <button
              type="button"
              className="icon-btn ghost"
              onClick={onClose}
              aria-label={t("common.close")}
            >
              ×
            </button>
          </header>
          <div className="modal-body frame-compare-body">
            <p className="frame-compare-lead">{t("timeline.compareLead")}</p>
            <div className="frame-compare-selects">
              <label className="theme-field">
                <span>{t("timeline.compareA")}</span>
                <select
                  value={indexA}
                  onChange={(e) => setIndexA(+e.target.value)}
                >
                  {frames.map((f, i) => (
                    <option key={f.id} value={i}>
                      {String(i + 1).padStart(2, "0")} — {f.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="theme-field">
                <span>{t("timeline.compareB")}</span>
                <select
                  value={indexB}
                  onChange={(e) => setIndexB(+e.target.value)}
                >
                  {frames.map((f, i) => (
                    <option key={f.id} value={i}>
                      {String(i + 1).padStart(2, "0")} — {f.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="frame-compare-stats">
              {t("timeline.compareDiff", { count: diffCount, total: width * height })}
            </p>
            <div className="frame-compare-previews">
              <PreviewCanvas
                pixels={compA}
                width={width}
                height={height}
                label={t("timeline.compareA")}
              />
              <PreviewCanvas
                pixels={diff}
                width={width}
                height={height}
                label={t("timeline.compareDiffLabel")}
              />
              <PreviewCanvas
                pixels={compB}
                width={width}
                height={height}
                label={t("timeline.compareB")}
              />
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
