import { compositeFrame } from "./composite";
import type { Frame } from "../types";
import { getPixel, type Rgba } from "./color";

function isOpaque(c: Rgba): boolean {
  return c.a > 0;
}

function colorsEqualish(
  a: { r: number; g: number; b: number; a: number },
  b: { r: number; g: number; b: number; a: number },
): boolean {
  return (
    a.r === b.r && a.g === b.g && a.b === b.b && Math.abs(a.a - b.a) <= 8
  );
}

/** Count left/right and top/bottom edge mismatches (tile seam issues). */
export function countTileSeamIssues(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): number {
  let issues = 0;
  if (width < 2 || height < 2) return 0;

  for (let y = 0; y < height; y++) {
    const l = getPixel(pixels, 0, y, width);
    const r = getPixel(pixels, width - 1, y, width);
    if (
      (isOpaque(l) && isOpaque(r) && !colorsEqualish(l, r)) ||
      isOpaque(l) !== isOpaque(r)
    ) {
      issues++;
    }
  }
  for (let x = 0; x < width; x++) {
    const t = getPixel(pixels, x, 0, width);
    const b = getPixel(pixels, x, height - 1, width);
    if (
      (isOpaque(t) && isOpaque(b) && !colorsEqualish(t, b)) ||
      isOpaque(t) !== isOpaque(b)
    ) {
      issues++;
    }
  }
  return issues;
}

export function seamIssuesForFrame(
  frame: Frame,
  width: number,
  height: number,
): number {
  const comp = compositeFrame(frame, width, height);
  return countTileSeamIssues(comp, width, height);
}

/** RGBA buffer for a 3×3 tiled preview (view only). */
export function buildTilePreviewPixels(
  frame: Frame,
  width: number,
  height: number,
): { pixels: Uint8ClampedArray; outW: number; outH: number } {
  const comp = compositeFrame(frame, width, height);
  const outW = width * 3;
  const outH = height * 3;
  const out = new Uint8ClampedArray(outW * outH * 4);

  for (let ty = 0; ty < 3; ty++) {
    for (let tx = 0; tx < 3; tx++) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const si = (y * width + x) * 4;
          const dx = tx * width + x;
          const dy = ty * height + y;
          const di = (dy * outW + dx) * 4;
          out[di] = comp[si];
          out[di + 1] = comp[si + 1];
          out[di + 2] = comp[si + 2];
          out[di + 3] = comp[si + 3];
        }
      }
    }
  }
  return { pixels: out, outW, outH };
}
