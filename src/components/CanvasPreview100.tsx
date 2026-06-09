import { useEffect, useRef } from "react";
import { compositeFrame } from "../lib/composite";
import {
  blitPixelsToCanvas,
} from "../lib/pixelCanvasDisplay";
import { useTranslation } from "../hooks/useTranslation";
import { useCaptionDrag } from "../hooks/useCaptionDrag";
import { FloatPanelDragHeader } from "./FloatPanelDragHeader";
import { useEditorStore } from "../store/editorStore";

const PREVIEW_MAX = 192;

export function CanvasPreview100() {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const canvasRevision = useEditorStore((s) => s.canvasRevision);
  const zoomRevision = useEditorStore((s) => s.zoomRevision);
  const showPreview100 = useEditorStore((s) => s.showPreview100);
  const togglePreview100 = useEditorStore((s) => s.togglePreview100);
  const flipViewH = useEditorStore((s) => s.flipViewH);
  const flipViewV = useEditorStore((s) => s.flipViewV);
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    positionStyle,
    onCaptionPointerDown,
    wasDraggedRef,
  } = useCaptionDrag(panelRef);

  const { width, height, frames, currentFrameIndex } = project;
  const frame = frames[currentFrameIndex];

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const comp = compositeFrame(frame, width, height);
    blitPixelsToCanvas(el, comp, width, height, {
      displayScale: 1,
      flipH: flipViewH,
      flipV: flipViewV,
    });
  }, [
    project,
    frame,
    width,
    height,
    flipViewH,
    flipViewV,
    canvasRevision,
    zoomRevision,
  ]);

  if (!showPreview100) {
    return (
      <button
        ref={panelRef as React.RefObject<HTMLButtonElement>}
        type="button"
        className="preview-100-toggle collapsed preview-100-caption"
        style={positionStyle}
        data-float-panel="preview100"
        onPointerDown={onCaptionPointerDown}
        onClick={() => {
          if (wasDraggedRef.current) return;
          togglePreview100();
        }}
        title={t("preview100.showTitle", { drag: t("floatPanel.dragTitle") })}
      >
        {t("preview100.collapsed")}
      </button>
    );
  }

  const needsScroll = width > PREVIEW_MAX || height > PREVIEW_MAX;

  return (
    <div
      ref={panelRef}
      className="canvas-preview-100 canvas-float-panel"
      style={positionStyle}
      data-float-panel="preview100"
      aria-label={t("preview100.aria")}
    >
      <FloatPanelDragHeader
        className="preview-100-header"
        title={
          <div className="preview-100-labels">
            <span className="preview-100-title">{t("preview100.title")}</span>
            <span className="preview-100-size">
              {t("preview100.size", { w: width, h: height })}
            </span>
          </div>
        }
        onPointerDown={onCaptionPointerDown}
        actions={
          <button
            type="button"
            className="preview-100-close"
            onClick={togglePreview100}
            aria-label={t("preview100.close")}
          >
            ×
          </button>
        }
      />

      <div className={`preview-100-viewport ${needsScroll ? "scrollable" : ""}`}>
        <div
          className="preview-100-stage checker-bg"
          style={{ width, height }}
        >
          <canvas ref={canvasRef} className="preview-100-canvas" />
        </div>
      </div>
    </div>
  );
}
