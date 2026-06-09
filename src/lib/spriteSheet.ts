import type { Frame } from "../types";
import { compositeFrame } from "./composite";
import {
  deriveFrameAnimations,
  framePivot,
  normalizeFrameTag,
  spriteNameForFrame,
} from "./frameMeta";

export type SpriteSheetLayout = "horizontal" | "vertical" | "grid";

export interface SpriteSheetGameExportOptions {
  godot?: boolean;
  unity?: boolean;
  aseprite?: boolean;
  pixelsPerUnit?: number;
}

export interface SpriteSheetExportOptions {
  layout: SpriteSheetLayout;
  padding: number;
  includeMetadata: boolean;
  /** Grid layout only: fixed column count (default: auto sqrt) */
  gridColumns?: number;
  /** Timeline FPS written into metadata */
  fps?: number;
  /** Per-tag FPS overrides (tag name → fps) */
  tagFps?: Record<string, number>;
  gameExport?: SpriteSheetGameExportOptions;
}

/** Store / UI request: sprite sheet options plus optional frame subset. */
export interface SpriteSheetExportRequest extends SpriteSheetExportOptions {
  /** Subset of project.frames indices to pack (in order). */
  frameIndices?: number[];
  bundleFileName?: string;
}

export interface SpriteSheetFrameRect {
  index: number;
  name: string;
  tag: string;
  spriteName: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pivotX: number;
  pivotY: number;
}

export interface SpriteSheetAnimationMeta {
  name: string;
  frameIndices: number[];
  spriteNames: string[];
  fps: number;
}

export interface SpriteSheetMetadata {
  version: 2;
  frameWidth: number;
  frameHeight: number;
  layout: SpriteSheetLayout;
  columns: number;
  rows: number;
  padding: number;
  sheetWidth: number;
  sheetHeight: number;
  fps: number;
  frames: SpriteSheetFrameRect[];
  animations: SpriteSheetAnimationMeta[];
}

export function computeSpriteSheetGrid(
  frameCount: number,
  layout: SpriteSheetLayout,
  gridColumns?: number,
): { columns: number; rows: number } {
  const n = Math.max(1, frameCount);
  if (layout === "horizontal") return { columns: n, rows: 1 };
  if (layout === "vertical") return { columns: 1, rows: n };
  if (gridColumns != null && gridColumns > 0) {
    const columns = Math.min(n, Math.max(1, Math.floor(gridColumns)));
    const rows = Math.ceil(n / columns);
    return { columns, rows };
  }
  const columns = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / columns);
  return { columns, rows };
}

export function buildSpriteSheetMetadata(
  frames: Frame[],
  frameWidth: number,
  frameHeight: number,
  options: SpriteSheetExportOptions,
): SpriteSheetMetadata {
  const { columns, rows } = computeSpriteSheetGrid(
    frames.length,
    options.layout,
    options.gridColumns,
  );
  const pad = Math.max(0, Math.min(32, options.padding));
  const cellW = frameWidth + pad;
  const cellH = frameHeight + pad;
  const sheetWidth = columns * cellW - (columns > 0 ? pad : 0);
  const sheetHeight = rows * cellH - (rows > 0 ? pad : 0);
  const defaultFps = Math.max(1, Math.min(60, options.fps ?? 8));

  const frameRects: SpriteSheetFrameRect[] = frames.map((f, index) => {
    const col = options.layout === "vertical" ? 0 : index % columns;
    const row =
      options.layout === "horizontal"
        ? 0
        : options.layout === "vertical"
          ? index
          : Math.floor(index / columns);
    const pivot = framePivot(f, frameWidth, frameHeight);
    return {
      index,
      name: f.name,
      tag: normalizeFrameTag(f.tag),
      spriteName: spriteNameForFrame(f, index),
      x: col * cellW,
      y: row * cellH,
      w: frameWidth,
      h: frameHeight,
      pivotX: pivot.x,
      pivotY: pivot.y,
    };
  });

  const animations: SpriteSheetAnimationMeta[] = deriveFrameAnimations(
    frames,
  ).map((a) => ({
    name: a.name,
    frameIndices: a.frameIndices,
    spriteNames: a.frameIndices.map((i) => spriteNameForFrame(frames[i], i)),
    fps: Math.max(
      1,
      Math.min(60, options.tagFps?.[a.name] ?? defaultFps),
    ),
  }));

  return {
    version: 2,
    frameWidth,
    frameHeight,
    layout: options.layout,
    columns,
    rows,
    padding: pad,
    sheetWidth,
    sheetHeight,
    fps: defaultFps,
    frames: frameRects,
    animations,
  };
}

export function renderSpriteSheetPixels(
  frames: Frame[],
  frameWidth: number,
  frameHeight: number,
  options: SpriteSheetExportOptions,
): { pixels: Uint8ClampedArray; meta: SpriteSheetMetadata } {
  const meta = buildSpriteSheetMetadata(frames, frameWidth, frameHeight, options);
  const pixels = new Uint8ClampedArray(meta.sheetWidth * meta.sheetHeight * 4);

  for (const rect of meta.frames) {
    const comp = compositeFrame(frames[rect.index], frameWidth, frameHeight);
    for (let y = 0; y < frameHeight; y++) {
      for (let x = 0; x < frameWidth; x++) {
        const si = (y * frameWidth + x) * 4;
        const dx = rect.x + x;
        const dy = rect.y + y;
        const di = (dy * meta.sheetWidth + dx) * 4;
        pixels[di] = comp[si];
        pixels[di + 1] = comp[si + 1];
        pixels[di + 2] = comp[si + 2];
        pixels[di + 3] = comp[si + 3];
      }
    }
  }

  return { pixels, meta };
}
