/** Infer RGBA buffer dimensions when metadata and byte length disagree. */
export function resolvePixelBufferSize(
  pixels: Uint8ClampedArray,
  fallbackW: number,
  fallbackH: number,
): { w: number; h: number } {
  const expected = fallbackW * fallbackH * 4;
  if (pixels.length === expected) {
    return { w: fallbackW, h: fallbackH };
  }

  const cells = Math.floor(pixels.length / 4);
  if (cells <= 0) return { w: fallbackW, h: fallbackH };

  if (
    fallbackW > 0 &&
    fallbackH > 0 &&
    cells === fallbackW * fallbackH
  ) {
    return { w: fallbackW, h: fallbackH };
  }

  // Square buffers (32×32, 64×64, …) — check before width factoring.
  const side = Math.round(Math.sqrt(cells));
  if (side > 0 && side * side === cells) {
    return { w: side, h: side };
  }

  if (fallbackW > 0 && cells % fallbackW === 0) {
    const h = cells / fallbackW;
    if (fallbackH <= 0 || h === fallbackH) {
      return { w: fallbackW, h };
    }
  }

  if (fallbackH > 0 && cells % fallbackH === 0) {
    const w = cells / fallbackH;
    if (fallbackW <= 0 || w === fallbackW) {
      return { w, h: fallbackH };
    }
  }

  return { w: fallbackW, h: fallbackH };
}

function ensurePixelBufferLength(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const need = width * height * 4;
  if (pixels.length === need) return pixels;
  const out = new Uint8ClampedArray(need);
  out.set(pixels.subarray(0, Math.min(pixels.length, need)));
  return out;
}

/**
 * Scales RGBA pixel data with nearest-neighbor sampling.
 */
export function scalePixelsToSize(
  pixels: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): Uint8ClampedArray {
  if (srcW === dstW && srcH === dstH) {
    return ensurePixelBufferLength(
      new Uint8ClampedArray(pixels),
      dstW,
      dstH,
    );
  }

  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext("2d")!;
  const expectedSrcLen = srcW * srcH * 4;
  const safeSrc =
    pixels.length === expectedSrcLen
      ? new Uint8ClampedArray(pixels)
      : (() => {
          // Guard against corrupted/mismatched layer buffers to avoid ImageData throw.
          const normalized = new Uint8ClampedArray(expectedSrcLen);
          normalized.set(pixels.subarray(0, Math.min(pixels.length, expectedSrcLen)));
          return normalized;
        })();
  srcCtx.putImageData(new ImageData(safeSrc, srcW, srcH), 0, 0);

  const dstCanvas = document.createElement("canvas");
  dstCanvas.width = dstW;
  dstCanvas.height = dstH;
  const dstCtx = dstCanvas.getContext("2d")!;
  dstCtx.imageSmoothingEnabled = false;
  dstCtx.clearRect(0, 0, dstW, dstH);
  dstCtx.drawImage(srcCanvas, 0, 0, srcW, srcH, 0, 0, dstW, dstH);

  return new Uint8ClampedArray(dstCtx.getImageData(0, 0, dstW, dstH).data);
}

/**
 * Loads a PNG (or any image) and scales it to target size with nearest-neighbor sampling.
 */
export async function loadImageScaledToCanvas(
  file: File,
  targetW: number,
  targetH: number,
): Promise<Uint8ClampedArray> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Not an image file");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    return scalePixelsToSize(
      new Uint8ClampedArray(data),
      bitmap.width,
      bitmap.height,
      targetW,
      targetH,
    );
  } finally {
    bitmap.close();
  }
}
