import { getPixel, type Rgba } from "../color";

function colorDist(a: Rgba, b: Rgba): number {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}
import { AI_CORRECTION_ORDER } from "./types";
import type { AiCorrectionId } from "./types";

export interface AiCorrectionSuggestion {
  id: AiCorrectionId;
  count: number;
}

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

/** レイヤーを走査し、有効な補正提案を返す（軽量ヒューリスティック） */
export function analyzeLayerSuggestions(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): AiCorrectionSuggestion[] {
  if (width < 1 || height < 1) return [];

  let isolated = 0;
  let thinProtrusion = 0;
  let outlineGaps = 0;
  let fillLeaks = 0;
  let aaCandidates = 0;
  let mergeableColors = 0;
  let seamIssues = 0;

  const colors: Rgba[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = getPixel(pixels, x, y, width);
      if (isOpaque(c)) {
        colors.push(c);
        const n8 = countOpaqueNeighbors8(pixels, x, y, width, height);
        const n4 = countOpaqueNeighbors4(pixels, x, y, width, height);
        if (n8 <= 1) isolated++;
        if (n4 <= 1) thinProtrusion++;
        for (const [dx, dy] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ] as const) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (!isOpaque(getPixel(pixels, nx, ny, width))) aaCandidates++;
        }
      } else {
        const n4 = countOpaqueNeighbors4(pixels, x, y, width, height);
        if (n4 >= 3) outlineGaps++;
        if (n4 === 4) fillLeaks++;
      }
    }
  }

  const reps: Rgba[] = [];
  for (const c of colors) {
    let merged = false;
    for (const r of reps) {
      if (colorDist(r, c) <= 28) {
        merged = true;
        break;
      }
    }
    if (!merged) reps.push(c);
  }
  if (reps.length > 1) {
    let pairs = 0;
    for (let i = 0; i < reps.length; i++) {
      for (let j = i + 1; j < reps.length; j++) {
        if (colorDist(reps[i], reps[j]) <= 28) pairs++;
      }
    }
    mergeableColors = pairs;
  }

  if (width >= 2 && height >= 2) {
    for (let y = 0; y < height; y++) {
      const l = getPixel(pixels, 0, y, width);
      const r = getPixel(pixels, width - 1, y, width);
      if (
        (isOpaque(l) && isOpaque(r) && !colorsEqualish(l, r)) ||
        (isOpaque(l) !== isOpaque(r))
      ) {
        seamIssues++;
      }
    }
    for (let x = 0; x < width; x++) {
      const t = getPixel(pixels, x, 0, width);
      const b = getPixel(pixels, x, height - 1, width);
      if (
        (isOpaque(t) && isOpaque(b) && !colorsEqualish(t, b)) ||
        (isOpaque(t) !== isOpaque(b))
      ) {
        seamIssues++;
      }
    }
  }

  const counts: Partial<Record<AiCorrectionId, number>> = {
    removeNoise: isolated,
    smoothLine: Math.max(0, thinProtrusion - isolated),
    closeOutline: outlineGaps,
    fillLeak: fillLeaks,
    suggestAa: aaCandidates,
    optimizePalette: mergeableColors,
    tileSeam: seamIssues,
  };

  const out: AiCorrectionSuggestion[] = [];
  for (const id of AI_CORRECTION_ORDER) {
    const count = counts[id] ?? 0;
    const min = id === "optimizePalette" ? 1 : 1;
    if (count >= min) out.push({ id, count });
  }
  return out;
}

function colorsEqualish(a: Rgba, b: Rgba): boolean {
  return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
}
