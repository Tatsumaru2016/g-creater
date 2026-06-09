/** Canvas overlay helpers for marquee selection UX. */

import type { CanvasSelectionColors } from "./uiColor";

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function rectPixels(rect: PixelRect, zoom: number) {
  return {
    px: rect.x * zoom,
    py: rect.y * zoom,
    rw: rect.w * zoom,
    rh: rect.h * zoom,
  };
}

/** Dim only the area outside the selection (4-rect, reliable). */
export function drawDimOutsideSelection(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  rect: PixelRect,
  zoom: number,
  colors: CanvasSelectionColors,
) {
  const { px, py, rw, rh } = rectPixels(rect, zoom);

  ctx.save();
  ctx.fillStyle = colors.dimMask;
  if (py > 0) ctx.fillRect(0, 0, canvasW, py);
  if (py + rh < canvasH) {
    ctx.fillRect(0, py + rh, canvasW, canvasH - py - rh);
  }
  if (px > 0) ctx.fillRect(0, py, px, rh);
  if (px + rw < canvasW) {
    ctx.fillRect(px + rw, py, canvasW - px - rw, rh);
  }
  ctx.restore();
}

/** Cover original pixels under the floating selection (stays opaque on canvas). */
export function paintSelectionCutout(
  ctx: CanvasRenderingContext2D,
  rect: PixelRect,
  zoom: number,
) {
  const { px, py, rw, rh } = rectPixels(rect, zoom);
  ctx.save();
  // Clear to reveal canvas checker background.
  ctx.clearRect(px, py, rw, rh);
  ctx.restore();
}

export function drawMarqueeRect(
  ctx: CanvasRenderingContext2D,
  rect: PixelRect,
  zoom: number,
  colors: CanvasSelectionColors,
  opts: { dashOffset?: number; fill?: boolean; preview?: boolean },
) {
  const { px, py, rw, rh } = rectPixels(rect, zoom);
  const dashOffset = opts.dashOffset ?? 0;

  if (opts.fill) {
    ctx.save();
    ctx.fillStyle = opts.preview ? colors.fillPreview : colors.fillActive;
    ctx.fillRect(px, py, rw, rh);
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = colors.strokeOuter;
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 1, py + 1, Math.max(0, rw - 2), Math.max(0, rh - 2));

  ctx.strokeStyle = opts.preview ? colors.strokePreview : colors.strokePrimary;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = dashOffset;
  ctx.strokeRect(px + 0.5, py + 0.5, Math.max(0, rw - 1), Math.max(0, rh - 1));
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawFloatingSelection(
  ctx: CanvasRenderingContext2D,
  pixels: Uint8ClampedArray,
  rect: PixelRect,
  zoom: number,
  canvasBgColor: string,
) {
  const { px, py, rw, rh } = rectPixels(rect, zoom);
  const off = document.createElement("canvas");
  off.width = rect.w;
  off.height = rect.h;
  const octx = off.getContext("2d")!;
  octx.fillStyle = canvasBgColor;
  octx.fillRect(0, 0, rect.w, rect.h);
  octx.putImageData(
    new ImageData(new Uint8ClampedArray(pixels), rect.w, rect.h),
    0,
    0,
  );
  ctx.drawImage(off, 0, 0, rect.w, rect.h, px, py, rw, rh);
}
