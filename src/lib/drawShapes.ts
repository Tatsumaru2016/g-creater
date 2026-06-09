import { drawLine } from "./floodFill";
import { setPixel, type Rgba } from "./color";
import type { ShapeKind } from "../types";

function plot(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  color: Rgba,
) {
  if (x >= 0 && x < w && y >= 0 && y < h) {
    setPixel(data, x, y, w, color);
  }
}

export function normalizeBox(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): { x: number; y: number; w: number; h: number } {
  const x = Math.min(x0, x1);
  const y = Math.min(y0, y1);
  return {
    x,
    y,
    w: Math.max(1, Math.abs(x1 - x0) + 1),
    h: Math.max(1, Math.abs(y1 - y0) + 1),
  };
}

export function drawRectOutline(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: Rgba,
) {
  const box = normalizeBox(x0, y0, x1, y1);
  const x = box.x;
  const y = box.y;
  const rw = box.w;
  const rh = box.h;

  if (rw === 1 && rh === 1) {
    plot(data, w, h, x, y, color);
    return;
  }
  if (rh === 1) {
    drawLine(data, w, h, x, y, x + rw - 1, y, color);
    return;
  }
  if (rw === 1) {
    drawLine(data, w, h, x, y, x, y + rh - 1, color);
    return;
  }

  const x2 = x + rw - 1;
  const y2 = y + rh - 1;
  drawLine(data, w, h, x, y, x2, y, color);
  drawLine(data, w, h, x, y2, x2, y2, color);
  drawLine(data, w, h, x, y, x, y2, color);
  drawLine(data, w, h, x2, y, x2, y2, color);
}

export function drawCircleOutline(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  color: Rgba,
) {
  const r = Math.max(0, Math.round(Math.hypot(x1 - cx, y1 - cy)));
  if (r === 0) {
    plot(data, w, h, cx, cy, color);
    return;
  }

  let x = 0;
  let y = r;
  let d = 1 - r;

  const mirror = (px: number, py: number) => {
    plot(data, w, h, px, py, color);
  };

  const plotOctants = (px: number, py: number) => {
    mirror(cx + px, cy + py);
    mirror(cx - px, cy + py);
    mirror(cx + px, cy - py);
    mirror(cx - px, cy - py);
    mirror(cx + py, cy + px);
    mirror(cx - py, cy + px);
    mirror(cx + py, cy - px);
    mirror(cx - py, cy - px);
  };

  plotOctants(x, y);
  while (x < y) {
    if (d < 0) d += 2 * x + 3;
    else {
      d += 2 * (x - y) + 5;
      y--;
    }
    x++;
    plotOctants(x, y);
  }
}

export function drawEllipseOutline(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: Rgba,
) {
  const box = normalizeBox(x0, y0, x1, y1);
  if (box.w === 1 && box.h === 1) {
    plot(data, w, h, box.x, box.y, color);
    return;
  }
  if (box.w === 1 || box.h === 1) {
    drawRectOutline(data, w, h, x0, y0, x1, y1, color);
    return;
  }

  const cx = box.x + (box.w - 1) / 2;
  const cy = box.y + (box.h - 1) / 2;
  const rx = (box.w - 1) / 2;
  const ry = (box.h - 1) / 2;

  let x = 0;
  let y = Math.round(ry);
  const rx2 = rx * rx;
  const ry2 = ry * ry;
  let dx = 2 * ry2 * x;
  let dy = 2 * rx2 * y;
  let d1 = ry2 - rx2 * ry + 0.25 * rx2;
  const plot4 = (px: number, py: number) => {
    plot(data, w, h, Math.round(cx + px), Math.round(cy + py), color);
    plot(data, w, h, Math.round(cx - px), Math.round(cy + py), color);
    plot(data, w, h, Math.round(cx + px), Math.round(cy - py), color);
    plot(data, w, h, Math.round(cx - px), Math.round(cy - py), color);
  };

  while (dx < dy) {
    plot4(x, y);
    if (d1 < 0) {
      x++;
      dx += 2 * ry2;
      d1 += dx + ry2;
    } else {
      x++;
      y--;
      dx += 2 * ry2;
      dy -= 2 * rx2;
      d1 += dx - dy + ry2;
    }
  }

  let d2 = ry2 * (x + 0.5) * (x + 0.5) + rx2 * (y - 1) * (y - 1) - rx2 * ry2;
  while (y >= 0) {
    plot4(x, y);
    if (d2 > 0) {
      y--;
      dy -= 2 * rx2;
      d2 += rx2 - dy;
    } else {
      y--;
      x++;
      dx += 2 * ry2;
      dy -= 2 * rx2;
      d2 += dx - dy + rx2;
    }
  }
}

/** Quadratic Bézier through anchor (x0,y0), control (xc,yc), end (x1,y1). */
export function drawQuadraticBezier(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  xc: number,
  yc: number,
  x1: number,
  y1: number,
  color: Rgba,
) {
  const steps = Math.max(
    8,
    (Math.abs(x1 - x0) + Math.abs(y1 - y0) + Math.abs(xc - x0) + Math.abs(yc - y0)) *
      2,
  );
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = Math.round(u * u * x0 + 2 * u * t * xc + t * t * x1);
    const y = Math.round(u * u * y0 + 2 * u * t * yc + t * t * y1);
    plot(data, w, h, x, y, color);
  }
}

export function drawShape(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  kind: ShapeKind,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: Rgba,
  x2?: number,
  y2?: number,
) {
  switch (kind) {
    case "line":
      drawLine(data, w, h, x0, y0, x1, y1, color);
      break;
    case "circle":
      drawCircleOutline(data, w, h, x0, y0, x1, y1, color);
      break;
    case "rect":
      drawRectOutline(data, w, h, x0, y0, x1, y1, color);
      break;
    case "ellipse":
      drawEllipseOutline(data, w, h, x0, y0, x1, y1, color);
      break;
    case "bezier":
      if (x2 != null && y2 != null) {
        drawQuadraticBezier(data, w, h, x0, y0, x1, y1, x2, y2, color);
      }
      break;
  }
}
