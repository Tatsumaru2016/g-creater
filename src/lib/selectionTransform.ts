import { TRANSPARENT, getPixel, setPixel, type Rgba } from "./color";

export function clearLayerRect(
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
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      setPixel(pixels, x, y, canvasW, TRANSPARENT);
    }
  }
}

export function stampBufferOnLayer(
  layer: Uint8ClampedArray,
  canvasW: number,
  canvasH: number,
  buffer: Uint8ClampedArray,
  bw: number,
  bh: number,
  dx: number,
  dy: number,
): void {
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const si = (y * bw + x) * 4;
      if (buffer[si + 3] === 0) continue;
      const tx = dx + x;
      const ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= canvasW || ty >= canvasH) continue;
      setPixel(layer, tx, ty, canvasW, {
        r: buffer[si],
        g: buffer[si + 1],
        b: buffer[si + 2],
        a: buffer[si + 3],
      });
    }
  }
}

export function rotateBuffer90CW(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { data: Uint8ClampedArray; w: number; h: number } {
  const nw = h;
  const nh = w;
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const nx = h - 1 - y;
      const ny = x;
      const di = (ny * nw + nx) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { data: out, w: nw, h: nh };
}

export function rotateBuffer90CCW(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { data: Uint8ClampedArray; w: number; h: number } {
  const nw = h;
  const nh = w;
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      const nx = y;
      const ny = w - 1 - x;
      const di = (ny * nw + nx) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { data: out, w: nw, h: nh };
}

export function scaleBufferNearest(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  factor: number,
): { data: Uint8ClampedArray; w: number; h: number } {
  const nw = Math.max(1, Math.round(w * factor));
  const nh = Math.max(1, Math.round(h * factor));
  const out = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(w - 1, Math.floor(x / factor));
      const sy = Math.min(h - 1, Math.floor(y / factor));
      const si = (sy * w + sx) * 4;
      const di = (y * nw + x) * 4;
      out[di] = data[si];
      out[di + 1] = data[si + 1];
      out[di + 2] = data[si + 2];
      out[di + 3] = data[si + 3];
    }
  }
  return { data: out, w: nw, h: nh };
}

export function pickNearestPaletteColor(color: Rgba, palette: Rgba[]): Rgba {
  let best = palette[0] ?? color;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const swatch of palette) {
    if (swatch.a === 0 && color.a === 0) return TRANSPARENT;
    const dr = color.r - swatch.r;
    const dg = color.g - swatch.g;
    const db = color.b - swatch.b;
    const da = (color.a === 0 ? 0 : color.a) - (swatch.a === 0 ? 0 : swatch.a);
    const dist = dr * dr + dg * dg + db * db + da * da * 4;
    if (dist < bestDist) {
      bestDist = dist;
      best = swatch;
    }
  }
  return { ...best };
}

export function quantizeRgbaBufferToPalette(
  data: Uint8ClampedArray,
  palette: Rgba[],
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const c: Rgba = {
      r: data[i],
      g: data[i + 1],
      b: data[i + 2],
      a: data[i + 3],
    };
    if (c.a === 0) {
      out[i + 3] = 0;
      continue;
    }
    const q = pickNearestPaletteColor(c, palette);
    out[i] = q.r;
    out[i + 1] = q.g;
    out[i + 2] = q.b;
    out[i + 3] = q.a;
  }
  return out;
}
