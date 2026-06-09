/** Flip RGBA buffer (w×h) horizontally. */
export function flipBufferHorizontal(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const di = (y * w + (w - 1 - x)) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return out;
}

/** Flip RGBA buffer (w×h) vertically. */
export function flipBufferVertical(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const di = ((h - 1 - y) * w + x) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return out;
}

function swapPixels(
  data: Uint8ClampedArray,
  canvasW: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  const i1 = (y1 * canvasW + x1) * 4;
  const i2 = (y2 * canvasW + x2) * 4;
  for (let c = 0; c < 4; c++) {
    const t = data[i1 + c];
    data[i1 + c] = data[i2 + c];
    data[i2 + c] = t;
  }
}

/** Flip a rectangular region on a full-canvas pixel layer horizontally. */
export function flipLayerRegionHorizontal(
  pixels: Uint8ClampedArray,
  canvasW: number,
  canvasH: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): void {
  const x0 = Math.max(0, rx);
  const y0 = Math.max(0, ry);
  const x1 = Math.min(canvasW, rx + rw);
  const y1 = Math.min(canvasH, ry + rh);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < 2 || h < 1) return;

  for (let py = 0; py < h; py++) {
    const y = y0 + py;
    for (let px = 0; px < Math.floor(w / 2); px++) {
      swapPixels(pixels, canvasW, x0 + px, y, x1 - 1 - px, y);
    }
  }
}

/** Flip a rectangular region on a full-canvas pixel layer vertically. */
export function flipLayerRegionVertical(
  pixels: Uint8ClampedArray,
  canvasW: number,
  canvasH: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): void {
  const x0 = Math.max(0, rx);
  const y0 = Math.max(0, ry);
  const x1 = Math.min(canvasW, rx + rw);
  const y1 = Math.min(canvasH, ry + rh);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w < 1 || h < 2) return;

  for (let px = 0; px < w; px++) {
    const x = x0 + px;
    for (let py = 0; py < Math.floor(h / 2); py++) {
      swapPixels(pixels, canvasW, x, y0 + py, x, y1 - 1 - py);
    }
  }
}
