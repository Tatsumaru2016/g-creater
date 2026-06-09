import { useEffect, useRef, useState } from "react";
import { useTranslation } from "../hooks/useTranslation";
import {
  CANVAS_PRESETS,
  MAX_CANVAS_SIZE,
  clampCanvasSize,
  isValidCanvasSize,
} from "../lib/canvasSizes";
import { limits } from "../lib/featureGate";

interface Props {
  initialW: number;
  initialH: number;
  /** When set with `h`, picker is controlled by parent (no internal reset from initialW). */
  w?: number;
  h?: number;
  onSubmit: (w: number, h: number) => void;
  submitLabel: string;
  hint?: string;
  /** Hide inline submit (use modal footer instead). */
  hideSubmit?: boolean;
  onDimensionsChange?: (w: number, h: number) => void;
}

export function CanvasSizePicker({
  initialW,
  initialH,
  w: controlledW,
  h: controlledH,
  onSubmit,
  submitLabel,
  hint,
  hideSubmit = false,
  onDimensionsChange,
}: Props) {
  const { t } = useTranslation();
  const controlled =
    controlledW !== undefined && controlledH !== undefined;
  const [internalW, setInternalW] = useState(initialW);
  const [internalH, setInternalH] = useState(initialH);
  const wRef = useRef(initialW);
  const hRef = useRef(initialH);

  const w = controlled ? controlledW : internalW;
  const h = controlled ? controlledH : internalH;

  useEffect(() => {
    if (controlled) return;
    setInternalW(initialW);
    setInternalH(initialH);
    wRef.current = initialW;
    hRef.current = initialH;
  }, [initialW, initialH, controlled]);

  useEffect(() => {
    if (!controlled || controlledW === undefined || controlledH === undefined) {
      return;
    }
    wRef.current = controlledW;
    hRef.current = controlledH;
  }, [controlled, controlledW, controlledH]);

  const setDimensions = (nextW: number, nextH: number) => {
    if (!Number.isFinite(nextW) || !Number.isFinite(nextH)) return;
    if (!controlled) {
      setInternalW(nextW);
      setInternalH(nextH);
    }
    wRef.current = nextW;
    hRef.current = nextH;
    onDimensionsChange?.(nextW, nextH);
  };

  const updateW = (next: number) => {
    if (!Number.isFinite(next)) return;
    setDimensions(next, hRef.current);
  };

  const updateH = (next: number) => {
    if (!Number.isFinite(next)) return;
    setDimensions(wRef.current, next);
  };

  const apply = () => {
    const width = clampCanvasSize(wRef.current);
    const height = clampCanvasSize(hRef.current);
    if (!isValidCanvasSize(width, height)) return;
    onSubmit(width, height);
  };

  const tierMax = Math.min(MAX_CANVAS_SIZE, limits().maxCanvasSize);
  const cw = Math.min(tierMax, clampCanvasSize(w));
  const ch = Math.min(tierMax, clampCanvasSize(h));

  return (
    <>
      {hint && <p className="modal-lead">{hint}</p>}

      <div className="preset-grid preset-grid-4">
        {CANVAS_PRESETS.filter(
          (p) => p.w <= tierMax && p.h <= tierMax,
        ).map((p) => (
          <button
            key={p.label}
            type="button"
            className={`preset-chip ${w === p.w && h === p.h ? "active" : ""}`}
            onClick={() => {
              setDimensions(p.w, p.h);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <h3 className="modal-subheading">{t("modals.freeSize")}</h3>
      <div className="size-inputs">
        <label>
          <span>{t("common.widthPx")}</span>
          <input
            type="number"
            min={1}
            max={tierMax}
            value={w}
            onChange={(e) => updateW(e.currentTarget.valueAsNumber)}
          />
        </label>
        <span className="size-x">×</span>
        <label>
          <span>{t("common.heightPx")}</span>
          <input
            type="number"
            min={1}
            max={tierMax}
            value={h}
            onChange={(e) => updateH(e.currentTarget.valueAsNumber)}
          />
        </label>
      </div>

      {!hideSubmit && (
        <button type="button" className="btn primary full-width" onClick={apply}>
          {submitLabel} ({cw}×{ch})
        </button>
      )}
    </>
  );
}

export function getClampedDimensions(w: number, h: number): { w: number; h: number } {
  return { w: clampCanvasSize(w), h: clampCanvasSize(h) };
}
