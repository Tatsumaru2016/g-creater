export const DEFAULT_CANVAS_SIZE = 32;

export const MAX_CANVAS_SIZE = 256;

export const CANVAS_PRESETS: { label: string; w: number; h: number }[] = [
  { label: "32×32", w: 32, h: 32 },
  { label: "64×64", w: 64, h: 64 },
  { label: "128×128", w: 128, h: 128 },
  { label: "256×256", w: 256, h: 256 },
];

export function clampCanvasSize(n: number): number {
  return Math.max(1, Math.min(MAX_CANVAS_SIZE, Math.round(n)));
}

export function isValidCanvasSize(w: number, h: number): boolean {
  return (
    Number.isFinite(w) &&
    Number.isFinite(h) &&
    w >= 1 &&
    h >= 1 &&
    w <= MAX_CANVAS_SIZE &&
    h <= MAX_CANVAS_SIZE
  );
}

export { autoZoomForCanvas } from "./canvasZoom";
