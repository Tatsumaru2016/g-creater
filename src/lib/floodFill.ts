import { colorsEqual, getPixel, pixelIndex, setPixel, type Rgba } from "./color";

export function floodFill(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  sx: number,
  sy: number,
  fill: Rgba,
): void {
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
  const target = getPixel(data, sx, sy, w);
  if (colorsEqual(target, fill)) return;

  const stack: [number, number][] = [[sx, sy]];
  const visited = new Uint8Array(w * h);

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    const vi = y * w + x;
    if (visited[vi]) continue;
    visited[vi] = 1;

    const cur = getPixel(data, x, y, w);
    if (!colorsEqual(cur, target)) continue;

    setPixel(data, x, y, w, fill);

    if (x > 0) stack.push([x - 1, y]);
    if (x < w - 1) stack.push([x + 1, y]);
    if (y > 0) stack.push([x, y - 1]);
    if (y < h - 1) stack.push([x, y + 1]);
  }
}

export function drawLine(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: Rgba,
): void {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;

  while (true) {
    if (x >= 0 && x < w && y >= 0 && y < h) {
      setPixel(data, x, y, w, color);
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

export function blit(
  dest: Uint8ClampedArray,
  dw: number,
  dh: number,
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
): void {
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const tx = dx + x;
      const ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= dw || ty >= dh) continue;
      const si = pixelIndex(x, y, sw);
      const di = pixelIndex(tx, ty, dw);
      if (src[si + 3] === 0) continue;
      dest[di] = src[si];
      dest[di + 1] = src[si + 1];
      dest[di + 2] = src[si + 2];
      dest[di + 3] = src[si + 3];
    }
  }
}
