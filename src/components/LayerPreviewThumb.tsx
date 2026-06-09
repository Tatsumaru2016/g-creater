import { useEffect, useRef } from "react";
import { drawLayerPreview } from "../lib/layerPreview";
import { useEditorStore } from "../store/editorStore";

export function LayerPreviewThumb({
  layerId,
  canvasWidth,
  canvasHeight,
  dimmed,
}: {
  layerId: string;
  canvasWidth: number;
  canvasHeight: number;
  dimmed?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const redraw = () => {
      const { project } = useEditorStore.getState();
      const frame = project.frames[project.currentFrameIndex];
      const layer = frame.layers.find((l) => l.id === layerId);
      if (!layer) return;
      drawLayerPreview(canvas, layer.pixels, canvasWidth, canvasHeight);
    };

    redraw();
    return useEditorStore.subscribe(redraw);
  }, [layerId, canvasWidth, canvasHeight]);

  return (
    <div
      className={`layer-preview-frame ${dimmed ? "dimmed" : ""}`}
      aria-hidden
    >
      <canvas ref={canvasRef} className="layer-preview-thumb" draggable={false} />
    </div>
  );
}
