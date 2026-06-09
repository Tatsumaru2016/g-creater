import type { Project } from "../types";

/** Stable key for canvas pixels / size / zoom — used to trigger redraws. */
export function getCanvasVisualKey(state: {
  project: Project;
  zoom: number;
  canvasRevision: number;
  zoomRevision: number;
  flipViewH: boolean;
  flipViewV: boolean;
}): string {
  const p = state.project;
  const frame = p.frames[p.currentFrameIndex];
  const layerBytes =
    frame?.layers.map((l) => l.pixels.byteLength).join(",") ?? "";
  return [
    p.width,
    p.height,
    state.zoom,
    state.canvasRevision,
    state.zoomRevision,
    p.currentFrameIndex,
    layerBytes,
    state.flipViewH ? 1 : 0,
    state.flipViewV ? 1 : 0,
  ].join(":");
}
