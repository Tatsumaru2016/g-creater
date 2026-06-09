import type { Rgba } from "../types";
import { PAINTNET_PALETTE_SWATCHES } from "./paintNetPalette";

export function rgbaToCss(c: Rgba): string {
  return `rgba(${c.r},${c.g},${c.b},${c.a / 255})`;
}

export function rgbaToHex(c: Rgba): string {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}

/** For &lt;input type="color"&gt; (no alpha). */
export function rgbaToHexRgb(c: Rgba): string {
  return rgbaToHex(c);
}

export function isTransparent(c: Rgba): boolean {
  return c.a === 0;
}

export function clampChannel(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function mergeRgbKeepAlpha(rgb: Rgba, alpha: number): Rgba {
  return {
    r: clampChannel(rgb.r),
    g: clampChannel(rgb.g),
    b: clampChannel(rgb.b),
    a: clampChannel(alpha),
  };
}

export function hexToRgba(hex: string, alpha = 255): Rgba | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
    a: alpha,
  };
}

export function parseRgbaString(s: string): Rgba | null {
  const hex = hexToRgba(s);
  if (hex) return hex;
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i.exec(
    s,
  );
  if (!m) return null;
  const a = m[4] !== undefined ? Math.round(parseFloat(m[4]) * 255) : 255;
  return {
    r: +m[1],
    g: +m[2],
    b: +m[3],
    a,
  };
}

export function colorsEqual(a: Rgba, b: Rgba): boolean {
  return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
}

export function cloneRgba(c: Rgba): Rgba {
  return { ...c };
}

export const TRANSPARENT: Rgba = { r: 0, g: 0, b: 0, a: 0 };

export const DEFAULT_PALETTE: Rgba[] = [
  { r: 0, g: 0, b: 0, a: 0 },
  ...PAINTNET_PALETTE_SWATCHES,
];

export function pixelIndex(x: number, y: number, w: number): number {
  return (y * w + x) * 4;
}

export function getPixel(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  w: number,
): Rgba {
  const i = pixelIndex(x, y, w);
  return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
}

export function setPixel(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  w: number,
  c: Rgba,
): void {
  const i = pixelIndex(x, y, w);
  data[i] = c.r;
  data[i + 1] = c.g;
  data[i + 2] = c.b;
  data[i + 3] = c.a;
}

export function createEmptyPixels(w: number, h: number): Uint8ClampedArray {
  return new Uint8ClampedArray(w * h * 4);
}

export function clonePixels(data: Uint8ClampedArray): Uint8ClampedArray {
  return new Uint8ClampedArray(data);
}
