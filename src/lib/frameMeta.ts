import { frameNameFromFile } from "./imageFiles";
import type { Frame } from "../types";

export const DEFAULT_FRAME_TAG = "default";

export type FramePivotPreset = "center" | "bottomCenter";

export function normalizeFrameTag(tag: string | undefined): string {
  const trimmed = (tag ?? "").trim().slice(0, 32);
  if (!trimmed) return DEFAULT_FRAME_TAG;
  return trimmed.replace(/[^\w-]/g, "_") || DEFAULT_FRAME_TAG;
}

export function framePivot(
  frame: Frame,
  canvasW: number,
  canvasH: number,
): { x: number; y: number } {
  return {
    x:
      frame.pivotX != null
        ? Math.max(0, Math.min(canvasW - 1, Math.round(frame.pivotX)))
        : Math.floor(canvasW / 2),
    y:
      frame.pivotY != null
        ? Math.max(0, Math.min(canvasH - 1, Math.round(frame.pivotY)))
        : Math.floor(canvasH / 2),
  };
}

export function pivotForPreset(
  preset: FramePivotPreset,
  canvasW: number,
  canvasH: number,
): { pivotX: number; pivotY: number } {
  const cx = Math.floor(canvasW / 2);
  const cy = Math.floor(canvasH / 2);
  if (preset === "bottomCenter") {
    return { pivotX: cx, pivotY: canvasH - 1 };
  }
  return { pivotX: cx, pivotY: cy };
}

export function spriteNameForFrame(frame: Frame, index: number): string {
  const tag = normalizeFrameTag(frame.tag);
  const safe = tag.replace(/[^\w-]/g, "_");
  return `${safe}_${String(index).padStart(2, "0")}`;
}

export interface FrameAnimationGroup {
  name: string;
  frameIndices: number[];
}

/** Parse `walk_01.png` / `idle-3` style names into animation tag + display name. */
export function parseFilenameMeta(filename: string): {
  name: string;
  tag?: string;
} {
  const base = frameNameFromFile(filename);
  const m = base.match(/^([a-zA-Z][\w-]*)[_\-\s]+(\d+)$/);
  if (m) {
    return { name: base, tag: normalizeFrameTag(m[1]) };
  }
  return { name: base };
}

export function deriveFrameAnimations(frames: Frame[]): FrameAnimationGroup[] {
  const order: string[] = [];
  const map = new Map<string, number[]>();
  frames.forEach((f, i) => {
    const name = normalizeFrameTag(f.tag);
    if (!map.has(name)) {
      map.set(name, []);
      order.push(name);
    }
    map.get(name)!.push(i);
  });
  return order.map((name) => ({
    name,
    frameIndices: map.get(name) ?? [],
  }));
}
