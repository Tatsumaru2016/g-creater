import { framePivot, spriteNameForFrame } from "./frameMeta";
import type { Frame } from "../types";
import type { SpriteSheetMetadata } from "./spriteSheet";

export interface GameExportOptions {
  textureFileName: string;
  fps: number;
  /** Unity: pixels per unit (default 100) */
  pixelsPerUnit?: number;
}

export function buildGodotSpriteJson(
  meta: SpriteSheetMetadata,
  frames: Frame[],
  options: GameExportOptions,
): Record<string, unknown> {
  const sprites = meta.frames.map((rect) => {
    const frame = frames[rect.index];
    const pivot = framePivot(frame, meta.frameWidth, meta.frameHeight);
    return {
      name: rect.spriteName,
      region: { x: rect.x, y: rect.y, w: rect.w, h: rect.h },
      pivot: { x: pivot.x, y: pivot.y },
      frameName: frame.name,
      tag: frame.tag ?? "default",
    };
  });

  return {
    format: "dotcreater-godot-v1",
    texture: options.textureFileName,
    size: { w: meta.frameWidth, h: meta.frameHeight },
    sheet: {
      width: meta.sheetWidth,
      height: meta.sheetHeight,
      padding: meta.padding,
      layout: meta.layout,
    },
    fps: options.fps,
    sprites,
    animations: meta.animations.map((a) => ({
      name: a.name,
      fps: a.fps,
      loop: true,
      frames: a.spriteNames,
    })),
  };
}

/** TexturePacker / Aseprite-compatible sheet JSON (simplified). */
export function buildAsepriteSheetJson(
  meta: SpriteSheetMetadata,
  frames: Frame[],
  options: GameExportOptions,
): Record<string, unknown> {
  const duration = Math.max(1, Math.round(1000 / options.fps));
  const frameEntries: Record<string, unknown> = {};

  for (const rect of meta.frames) {
    const frame = frames[rect.index];
    const key = `${rect.spriteName}.png`;
    frameEntries[key] = {
      frame: { x: rect.x, y: rect.y, w: rect.w, h: rect.h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: rect.w, h: rect.h },
      sourceSize: { w: rect.w, h: rect.h },
      pivot: {
        x: rect.pivotX / rect.w,
        y: rect.pivotY / rect.h,
      },
      duration,
    };
    void frame;
  }

  const frameTags = meta.animations
    .filter((a) => a.frameIndices.length > 0)
    .map((a) => ({
      name: a.name,
      from: a.frameIndices[0],
      to: a.frameIndices[a.frameIndices.length - 1],
      direction: "forward",
    }));

  return {
    frames: frameEntries,
    meta: {
      app: "G.creater / dotcreater",
      version: "1.0",
      image: options.textureFileName,
      format: "RGBA8888",
      size: { w: meta.sheetWidth, h: meta.sheetHeight },
      scale: "1",
      frameTags,
    },
  };
}

export function buildUnitySpriteJson(
  meta: SpriteSheetMetadata,
  frames: Frame[],
  options: GameExportOptions,
): Record<string, unknown> {
  const ppu = options.pixelsPerUnit ?? 100;
  const fw = meta.frameWidth;
  const fh = meta.frameHeight;
  const sprites = meta.frames.map((rect) => {
    const frame = frames[rect.index];
    const pivot = framePivot(frame, fw, fh);
    return {
      name: spriteNameForFrame(frame, rect.index),
      rect: {
        x: rect.x,
        y: meta.sheetHeight - rect.y - rect.h,
        width: rect.w,
        height: rect.h,
      },
      pivot: { x: pivot.x / fw, y: 1 - pivot.y / fh },
      alignment: "Custom",
      pixelsPerUnit: ppu,
      frameName: frame.name,
      tag: frame.tag ?? "default",
    };
  });

  return {
    format: "dotcreater-unity-v1",
    textureName: options.textureFileName.replace(/\.[^.]+$/, ""),
    textureFile: options.textureFileName,
    pixelsPerUnit: ppu,
    sheet: {
      width: meta.sheetWidth,
      height: meta.sheetHeight,
      padding: meta.padding,
    },
    fps: options.fps,
    sprites,
    animations: meta.animations.map((a) => ({
      name: a.name,
      frameRate: a.fps,
      loop: true,
      sprites: a.spriteNames,
    })),
  };
}
