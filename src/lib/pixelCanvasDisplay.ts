/** Pixel-accurate canvas display (nearest-neighbor, optional integer upscale). */

export function integerDisplayScale(
  width: number,
  height: number,
  minLongEdge = 64,
): number {
  const long = Math.max(width, height, 1);
  return Math.max(1, Math.floor(minLongEdge / long));
}

/** Blit RGBA buffer to a canvas with crisp pixels and correct devicePixelRatio. */
export function blitPixelsToCanvas(
  canvas: HTMLCanvasElement,
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  options?: {
    /** CSS pixels per art pixel (integer ≥ 1). */
    displayScale?: number;
    flipH?: boolean;
    flipV?: boolean;
  },
): { cssWidth: number; cssHeight: number; displayScale: number } {
  const displayScale = Math.max(1, Math.floor(options?.displayScale ?? 1));
  const cssWidth = width * displayScale;
  const cssHeight = height * displayScale;
  const dpr = window.devicePixelRatio || 1;
  const backingW = Math.max(1, Math.round(cssWidth * dpr));
  const backingH = Math.max(1, Math.round(cssHeight * dpr));

  canvas.width = backingW;
  canvas.height = backingH;
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;

  const ctx = canvas.getContext("2d");
  if (!ctx) return { cssWidth, cssHeight, displayScale };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, backingW, backingH);
  ctx.imageSmoothingEnabled = false;

  const off = document.createElement("canvas");
  off.width = width;
  off.height = height;
  const octx = off.getContext("2d");
  if (!octx) return { cssWidth, cssHeight, displayScale };
  octx.putImageData(
    new ImageData(new Uint8ClampedArray(pixels), width, height),
    0,
    0,
  );

  const drawW = cssWidth * dpr;
  const drawH = cssHeight * dpr;

  ctx.save();
  if (options?.flipH || options?.flipV) {
    ctx.translate(options.flipH ? drawW : 0, options.flipV ? drawH : 0);
    ctx.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1);
  }
  ctx.drawImage(off, 0, 0, width, height, 0, 0, drawW, drawH);
  ctx.restore();

  return { cssWidth, cssHeight, displayScale };
}
