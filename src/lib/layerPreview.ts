/** Draw layer pixels into a small preview canvas (nearest-neighbor). */
export function drawLayerPreview(
  canvas: HTMLCanvasElement,
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  maxSize = 64,
): { w: number; h: number } {
  const scale = Math.min(maxSize / width, maxSize / height, 1);
  const sw = Math.max(1, Math.floor(width * scale));
  const sh = Math.max(1, Math.floor(height * scale));
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(sw * dpr));
  canvas.height = Math.max(1, Math.round(sh * dpr));
  canvas.style.width = `${sw}px`;
  canvas.style.height = `${sh}px`;

  const ctx = canvas.getContext("2d");
  if (!ctx) return { w: sw, h: sh };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;

  const off = document.createElement("canvas");
  off.width = width;
  off.height = height;
  const octx = off.getContext("2d");
  if (!octx) return { w: sw, h: sh };
  octx.putImageData(
    new ImageData(new Uint8ClampedArray(pixels), width, height),
    0,
    0,
  );
  ctx.drawImage(off, 0, 0, width, height, 0, 0, sw * dpr, sh * dpr);
  return { w: sw, h: sh };
}
