import { compositeFrame } from "./composite";
import type { Frame } from "../types";

/** Max images loaded from one folder pick (user is warned before truncating). */
export const MAX_FOLDER_IMPORT_COUNT = 100;

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp)$/i;

const IMAGE_MIME =
  /^image\/(png|jpeg|gif|webp|bmp|x-ms-bmp|vnd\.wap\.wbmp)$/i;

export function isImageFile(file: File): boolean {
  if (file.type && IMAGE_MIME.test(file.type)) return true;
  return IMAGE_EXT.test(file.name);
}

export function frameNameFromFile(filename: string): string {
  return filename.replace(/\.[^.]+$/i, "") || filename;
}

export function isFrameEmpty(frame: Frame, width: number, height: number): boolean {
  const comp = compositeFrame(frame, width, height);
  for (let i = 3; i < comp.length; i += 4) {
    if (comp[i] !== 0) return false;
  }
  return true;
}
