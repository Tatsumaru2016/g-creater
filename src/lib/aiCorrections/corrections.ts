import {
  clonePixels,
  colorsEqual,
  getPixel,
  setPixel,
  TRANSPARENT,
  type Rgba,
} from "../color";
import type { AiCorrectionFn, AiCorrectionId } from "./types";

function isOpaque(c: Rgba): boolean {
  return c.a > 0;
}

function countOpaqueNeighbors4(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  w: number,
  h: number,
): number {
  let n = 0;
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  for (const [dx, dy] of dirs) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    if (isOpaque(getPixel(data, nx, ny, w))) n++;
  }
  return n;
}

function countOpaqueNeighbors8(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  w: number,
  h: number,
): number {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (isOpaque(getPixel(data, nx, ny, w))) n++;
    }
  }
  return n;
}

function majorityOpaqueNeighbor(
  data: Uint8ClampedArray,
  x: number,
  y: number,
  w: number,
  h: number,
): Rgba | null {
  const counts = new Map<string, { c: Rgba; n: number }>();
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  for (const [dx, dy] of dirs) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    const c = getPixel(data, nx, ny, w);
    if (!isOpaque(c)) continue;
    const key = `${c.r},${c.g},${c.b},${c.a}`;
    const cur = counts.get(key);
    if (cur) cur.n++;
    else counts.set(key, { c, n: 1 });
  }
  let best: { c: Rgba; n: number } | null = null;
  for (const v of counts.values()) {
    if (!best || v.n > best.n) best = v;
  }
  return best?.c ?? null;
}

function colorDist(a: Rgba, b: Rgba): number {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}

function blendHalf(a: Rgba, b: Rgba): Rgba {
  return {
    r: Math.round((a.r + b.r) / 2),
    g: Math.round((a.g + b.g) / 2),
    b: Math.round((a.b + b.b) / 2),
    a: Math.round((a.a + b.a) / 2),
  };
}

/** 孤立1px・細い突起を除去 */
export const removeNoise: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isOpaque(getPixel(out, x, y, w))) continue;
      if (countOpaqueNeighbors8(out, x, y, w, h) <= 1) {
        setPixel(out, x, y, w, TRANSPARENT);
      }
    }
  }
  return out;
};

/** 線のギザギザ（1px突起）を軽く整える */
export const smoothLine: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isOpaque(getPixel(out, x, y, w))) continue;
      const n4 = countOpaqueNeighbors4(out, x, y, w, h);
      if (n4 <= 1) setPixel(out, x, y, w, TRANSPARENT);
    }
  }
  return out;
};

/** 輪郭の1px穴を閉じる */
export const closeOutline: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(getPixel(out, x, y, w))) continue;
      const n = countOpaqueNeighbors4(out, x, y, w, h);
      if (n >= 3) {
        const fill = majorityOpaqueNeighbor(out, x, y, w, h);
        if (fill) setPixel(out, x, y, w, fill);
      }
    }
  }
  return out;
};

/** 塗り漏れ（1px穴）を塞ぐ */
export const fillLeak: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isOpaque(getPixel(out, x, y, w))) continue;
      if (countOpaqueNeighbors4(out, x, y, w, h) === 4) {
        const fill = majorityOpaqueNeighbor(out, x, y, w, h);
        if (fill) setPixel(out, x, y, w, fill);
      }
    }
  }
  return out;
};

/** 輪郭に中間色（AA）を提案配置 */
export const suggestAa: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = getPixel(out, x, y, w);
      if (!isOpaque(c)) continue;
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = getPixel(out, nx, ny, w);
        if (isOpaque(n)) continue;
        const aa = blendHalf(c, TRANSPARENT);
        if (aa.a > 0) setPixel(out, nx, ny, w, aa);
      }
    }
  }
  return out;
};

/** 近い色を統合 */
export const optimizePalette: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  const unique: Rgba[] = [];
  const findRep = (c: Rgba): Rgba => {
    for (const u of unique) {
      if (colorDist(u, c) <= 28) return u;
    }
    unique.push(c);
    return c;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = getPixel(out, x, y, w);
      if (!isOpaque(c)) continue;
      const rep = findRep(c);
      if (!colorsEqual(c, rep)) setPixel(out, x, y, w, rep);
    }
  }
  return out;
};

/** タイル端の継ぎ目を揃える */
export const tileSeam: AiCorrectionFn = (pixels, w, h) => {
  const out = clonePixels(pixels);
  if (w < 2 || h < 2) return out;

  for (let y = 0; y < h; y++) {
    const left = getPixel(out, 0, y, w);
    const right = getPixel(out, w - 1, y, w);
    if (isOpaque(left) && isOpaque(right)) {
      const m = blendHalf(left, right);
      setPixel(out, 0, y, w, m);
      setPixel(out, w - 1, y, w, m);
    } else if (isOpaque(left) && !isOpaque(right)) {
      setPixel(out, w - 1, y, w, left);
    } else if (!isOpaque(left) && isOpaque(right)) {
      setPixel(out, 0, y, w, right);
    }
  }

  for (let x = 0; x < w; x++) {
    const top = getPixel(out, x, 0, w);
    const bottom = getPixel(out, x, h - 1, w);
    if (isOpaque(top) && isOpaque(bottom)) {
      const m = blendHalf(top, bottom);
      setPixel(out, x, 0, w, m);
      setPixel(out, x, h - 1, w, m);
    } else if (isOpaque(top) && !isOpaque(bottom)) {
      setPixel(out, x, h - 1, w, top);
    } else if (!isOpaque(top) && isOpaque(bottom)) {
      setPixel(out, x, 0, w, bottom);
    }
  }

  return out;
};

export const AI_CORRECTIONS: Record<AiCorrectionId, AiCorrectionFn> = {
  smoothLine,
  closeOutline,
  fillLeak,
  suggestAa,
  optimizePalette,
  removeNoise,
  tileSeam,
  // handled in store as frame-aware operations
  alignCheck: (pixels) => clonePixels(pixels),
  lightInterpolate: (pixels) => clonePixels(pixels),
};

export function applyAiCorrection(
  id: AiCorrectionId,
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  return AI_CORRECTIONS[id](pixels, width, height);
}
