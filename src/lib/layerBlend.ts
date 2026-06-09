import type { LayerBlendMode, Rgba } from "../types";

export const LAYER_BLEND_MODES: LayerBlendMode[] = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "add",
  "difference",
];

function blendChannel(mode: LayerBlendMode, s: number, d: number): number {
  switch (mode) {
    case "multiply":
      return (s * d) / 255;
    case "screen":
      return 255 - ((255 - s) * (255 - d)) / 255;
    case "overlay":
      return d < 128
        ? (2 * s * d) / 255
        : 255 - (2 * (255 - s) * (255 - d)) / 255;
    case "darken":
      return Math.min(s, d);
    case "lighten":
      return Math.max(s, d);
    case "add":
      return Math.min(255, s + d);
    case "difference":
      return Math.abs(s - d);
    default:
      return s;
  }
}

function readPixel(data: Uint8ClampedArray, i: number): Rgba {
  return {
    r: data[i],
    g: data[i + 1],
    b: data[i + 2],
    a: data[i + 3],
  };
}

function writePixel(data: Uint8ClampedArray, i: number, c: Rgba): void {
  data[i] = c.r;
  data[i + 1] = c.g;
  data[i + 2] = c.b;
  data[i + 3] = c.a;
}

/** Porter-Duff source-over with optional Photoshop-style blend on RGB. */
export function compositePixel(
  dst: Rgba,
  src: Rgba,
  mode: LayerBlendMode,
  layerOpacity: number,
): Rgba {
  const as = (src.a / 255) * layerOpacity;
  if (as <= 0) return dst;

  const ad = dst.a / 255;
  const br = blendChannel(mode, src.r, dst.r);
  const bg = blendChannel(mode, src.g, dst.g);
  const bb = blendChannel(mode, src.b, dst.b);

  const outA = as + ad * (1 - as);
  if (outA <= 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  const inv = 1 - as;
  const outR = (br * as + dst.r * ad * inv) / outA;
  const outG = (bg * as + dst.g * ad * inv) / outA;
  const outB = (bb * as + dst.b * ad * inv) / outA;

  return {
    r: Math.round(Math.max(0, Math.min(255, outR))),
    g: Math.round(Math.max(0, Math.min(255, outG))),
    b: Math.round(Math.max(0, Math.min(255, outB))),
    a: Math.round(Math.max(0, Math.min(255, outA * 255))),
  };
}

/** Composite src layer onto dest buffer (same dimensions). */
export function compositeLayerOnto(
  dest: Uint8ClampedArray,
  src: Uint8ClampedArray,
  width: number,
  height: number,
  mode: LayerBlendMode,
  layerOpacity: number,
): void {
  const n = width * height * 4;
  for (let i = 0; i < n; i += 4) {
    const d = readPixel(dest, i);
    const s = readPixel(src, i);
    writePixel(dest, i, compositePixel(d, s, mode, layerOpacity));
  }
}
