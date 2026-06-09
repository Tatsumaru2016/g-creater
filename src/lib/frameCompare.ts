/** Highlight pixels that differ between two RGBA buffers (same dimensions). */

export function diffHighlightPixels(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  const n = w * h;
  for (let i = 0; i < n; i++) {
    const j = i * 4;
    const same =
      a[j] === b[j] &&
      a[j + 1] === b[j + 1] &&
      a[j + 2] === b[j + 2] &&
      a[j + 3] === b[j + 3];
    if (!same) {
      out[j] = 255;
      out[j + 1] = 64;
      out[j + 2] = 200;
      out[j + 3] = 255;
    }
  }
  return out;
}

export function countDifferentPixels(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
): number {
  let n = 0;
  for (let i = 3; i < a.length; i += 4) {
    if (
      a[i - 3] !== b[i - 3] ||
      a[i - 2] !== b[i - 2] ||
      a[i - 1] !== b[i - 1] ||
      a[i] !== b[i]
    ) {
      n++;
    }
  }
  return n;
}
