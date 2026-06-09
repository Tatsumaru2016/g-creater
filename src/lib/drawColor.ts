import type { ColorSlot } from "../store/editorStore";
import type { Rgba } from "../types";

/** 左クリック＝前景、右クリック＝背景（色取得・スロット指定用） */
export function pickColorSlotFromPointer(e: {
  button: number;
  buttons: number;
}): ColorSlot {
  if (e.button === 2) return "secondary";
  if ((e.buttons & 2) !== 0) return "secondary";
  return "primary";
}

/** 左クリック＝前景、右クリック＝背景（Alt も背景） */
export function isSecondaryDrawButton(e: {
  button: number;
  buttons: number;
  altKey: boolean;
}): boolean {
  if (e.altKey) return true;
  if (e.button === 2) return true;
  return (e.buttons & 2) !== 0;
}

export function getPaintColorForPointer(
  e: { button: number; buttons: number; altKey: boolean },
  primary: Rgba,
  secondary: Rgba,
): Rgba {
  return isSecondaryDrawButton(e) ? secondary : primary;
}
