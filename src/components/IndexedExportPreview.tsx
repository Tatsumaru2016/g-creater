import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { compositeFrame } from "../lib/composite";
import { quantizeRgbaBufferToPalette } from "../lib/selectionTransform";
import { useEditorStore } from "../store/editorStore";

const MAX_PREVIEW = 120;

export function IndexedExportPreview() {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const canvasRevision = useEditorStore((s) => s.canvasRevision);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { frames, currentFrameIndex, width, height, colorMode, palette } =
    project;

  const rgba = useMemo(() => {
    const frame = frames[currentFrameIndex];
    if (!frame) return null;
    let comp = compositeFrame(frame, width, height);
    if (colorMode === "indexed") {
      comp = quantizeRgbaBufferToPalette(comp, palette);
    }
    return comp;
  }, [
    frames,
    currentFrameIndex,
    width,
    height,
    colorMode,
    palette,
    canvasRevision,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !rgba) return;
    const scale = Math.min(MAX_PREVIEW / width, MAX_PREVIEW / height, 1);
    const sw = Math.max(1, Math.floor(width * scale));
    const sh = Math.max(1, Math.floor(height * scale));
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(sw, sh);
    const d = img.data;
    for (let y = 0; y < sh; y++) {
      const sy = Math.min(height - 1, Math.floor((y * height) / sh));
      for (let x = 0; x < sw; x++) {
        const sx = Math.min(width - 1, Math.floor((x * width) / sw));
        const si = (sy * width + sx) * 4;
        const di = (y * sw + x) * 4;
        d[di] = rgba[si];
        d[di + 1] = rgba[si + 1];
        d[di + 2] = rgba[si + 2];
        d[di + 3] = rgba[si + 3];
      }
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.putImageData(img, 0, 0);
  }, [rgba, width, height]);

  if (colorMode !== "indexed" || !rgba) return null;

  return (
    <div className="indexed-export-preview">
      <canvas ref={canvasRef} className="indexed-export-preview-canvas" />
      <p className="export-section-note">{t("export.indexedPreviewNote")}</p>
    </div>
  );
}
