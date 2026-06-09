import { rgbaToPngBlob } from "./pixelsToBlob";

const INTERNAL_CLIP_KEY = "dotcreater_clip";

export interface InternalClipPayload {
  w: number;
  h: number;
  data: number[];
}

export function writeInternalClip(payload: InternalClipPayload): void {
  localStorage.setItem(INTERNAL_CLIP_KEY, JSON.stringify(payload));
}

export function readInternalClip(): InternalClipPayload | null {
  try {
    const raw = localStorage.getItem(INTERNAL_CLIP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as InternalClipPayload;
    const w = Number(parsed.w);
    const h = Number(parsed.h);
    const data = parsed.data;
    if (
      !Number.isInteger(w) ||
      !Number.isInteger(h) ||
      w <= 0 ||
      h <= 0 ||
      !Array.isArray(data) ||
      data.length !== w * h * 4
    ) {
      return null;
    }
    return { w, h, data };
  } catch {
    return null;
  }
}

export function supportsSystemClipboard(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "clipboard" in navigator &&
    typeof ClipboardItem !== "undefined"
  );
}

export async function writeSelectionToSystemClipboard(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Promise<boolean> {
  if (!supportsSystemClipboard()) return false;
  try {
    const png = await rgbaToPngBlob(pixels, width, height);
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": png }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function readImageFromSystemClipboard(): Promise<{
  buffer: Uint8ClampedArray;
  width: number;
  height: number;
} | null> {
  if (!supportsSystemClipboard()) return null;
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      if (!item.types.includes("image/png")) continue;
      const blob = await item.getType("image/png");
      return await blobToRgba(blob);
    }
    return null;
  } catch {
    return null;
  }
}

async function blobToRgba(
  blob: Blob,
): Promise<{ buffer: Uint8ClampedArray; width: number; height: number }> {
  const bitmap = await createImageBitmap(blob);
  const width = bitmap.width;
  const height = bitmap.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("errors.imageLoadFailed");
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = ctx.getImageData(0, 0, width, height);
  return { buffer: image.data, width, height };
}
