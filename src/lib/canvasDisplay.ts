import { flushCanvasRedraw, flushRulerRedraw } from "./canvasRenderer";
import type { EditorState } from "../store/editorStore";
import { useEditorStore } from "../store/editorStore";

/** Key used to detect canvas size/zoom/pixel-buffer changes. */
export function selectCanvasDisplayKey(s: EditorState): string {
  const frame = s.project.frames[s.project.currentFrameIndex];
  const layerBytes =
    frame?.layers.map((l) => l.pixels.byteLength).join(",") ?? "";
  return `${s.project.width}x${s.project.height}:${s.zoom}:${s.canvasRevision}:${s.zoomRevision}:${s.showRulerX}:${s.showRulerY}:${layerBytes}`;
}

export function getCanvasDisplayKey(): string {
  return selectCanvasDisplayKey(useEditorStore.getState());
}

/** Subscribe to display-relevant store changes (size, zoom, pixels, rulers). */
export function subscribeCanvasDisplay(onChange: () => void): () => void {
  return useEditorStore.subscribe(selectCanvasDisplayKey, onChange);
}

/** Sync the main canvas element's CSS/backing size with store (before full draw). */
export function syncMainCanvasSizeFromStore(): void {
  const canvas = document.querySelector<HTMLCanvasElement>(".pixel-canvas");
  if (!canvas) return;
  const { project, zoom } = useEditorStore.getState();
  const cw = project.width * zoom;
  const ch = project.height * zoom;
  const dpr = window.devicePixelRatio || 1;
  const backingW = Math.max(1, Math.floor(cw * dpr));
  const backingH = Math.max(1, Math.floor(ch * dpr));
  canvas.width = backingW;
  canvas.height = backingH;
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
}

/** Run after layout has applied canvas CSS size (post-resize / ruler toggle). */
export function afterCanvasLayoutSettled(fn: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(fn);
  });
}

/** Scroll viewport so the pixel canvas is centered in the scroll area. */
export function centerViewportOnCanvas(): void {
  const viewport = document.querySelector<HTMLElement>(".canvas-viewport");
  const canvas = document.querySelector<HTMLCanvasElement>(".pixel-canvas");
  if (!viewport || !canvas) return;

  const vr = viewport.getBoundingClientRect();
  const cr = canvas.getBoundingClientRect();
  const left =
    viewport.scrollLeft +
    (cr.left - vr.left) -
    Math.max(0, (viewport.clientWidth - cr.width) / 2);
  const top =
    viewport.scrollTop +
    (cr.top - vr.top) -
    Math.max(0, (viewport.clientHeight - cr.height) / 2);
  viewport.scrollLeft = Math.max(0, left);
  viewport.scrollTop = Math.max(0, top);
}

/** Sync size, center, and repaint after canvas dimensions or ruler visibility change. */
export function settleCanvasViewportLayout(recenter = true): void {
  syncMainCanvasSizeFromStore();
  if (recenter) centerViewportOnCanvas();
  flushCanvasRedraw();
  flushRulerRedraw();
  afterCanvasLayoutSettled(() => {
    syncMainCanvasSizeFromStore();
    if (recenter) centerViewportOnCanvas();
    flushCanvasRedraw();
    flushRulerRedraw();
  });
}
