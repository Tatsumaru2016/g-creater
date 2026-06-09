import { GIFEncoder, applyPalette, quantize } from "gifenc";

import type { Frame, Project } from "../types";
import { compositeFrame } from "./composite";
import { quantizeRgbaBufferToPalette } from "./selectionTransform";

export interface GifExportOptions {
  fps?: number;
  /** Suggested download file name */
  fileName?: string;
  /** 0 = loop forever */
  repeat?: number;
  /** inclusive, 0-based */
  frameStart?: number;
  /** inclusive, 0-based */
  frameEnd?: number;
  /** Export these frames in order (overrides frameStart/frameEnd). */
  frameIndices?: number[];
  colorMode?: Project["colorMode"];
  palette?: Project["palette"];
}

function frameDelayMs(fps: number): number {
  const f = Math.max(1, Math.min(60, fps));
  return Math.max(20, Math.round(1000 / f));
}

function encodeFrame(rgba: Uint8ClampedArray): {
  index: Uint8Array;
  palette: number[][];
  transparentIndex: number;
} {
  const palette = quantize(rgba, 256);
  const index = applyPalette(rgba, palette);
  let transparentIndex = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] === 0) {
      transparentIndex = index[i >> 2] ?? 0;
      break;
    }
  }
  return { index, palette, transparentIndex };
}

export function renderProjectToGifBlob(
  frames: Frame[],
  width: number,
  height: number,
  options: GifExportOptions,
): Blob {
  if (frames.length === 0) {
    throw new Error("errors.gifNoFrames");
  }

  let exportFrames: Frame[];
  if (options.frameIndices?.length) {
    exportFrames = options.frameIndices
      .filter((i) => i >= 0 && i < frames.length)
      .map((i) => frames[i]);
  } else {
    const start = Math.max(0, options.frameStart ?? 0);
    const end = Math.min(
      frames.length - 1,
      options.frameEnd ?? frames.length - 1,
    );
    exportFrames = start <= end ? frames.slice(start, end + 1) : [];
  }
  if (exportFrames.length === 0) {
    throw new Error("errors.gifNoFrames");
  }

  const delay = frameDelayMs(options.fps ?? 8);
  const repeat = options.repeat ?? 0;
  const gif = GIFEncoder();
  const hasAlpha = exportFrames.some((frame) => {
    const comp = compositeFrame(frame, width, height);
    for (let i = 3; i < comp.length; i += 4) {
      if (comp[i] < 255) return true;
    }
    return false;
  });

  exportFrames.forEach((frame, i) => {
    let rgba = compositeFrame(frame, width, height);
    if (options.colorMode === "indexed" && options.palette) {
      rgba = quantizeRgbaBufferToPalette(rgba, options.palette);
    }
    const { index, palette, transparentIndex } = encodeFrame(rgba);
    gif.writeFrame(index, width, height, {
      palette: i === 0 ? palette : undefined,
      delay,
      repeat: i === 0 ? repeat : undefined,
      transparent: hasAlpha,
      transparentIndex,
      dispose: 2,
    });
  });

  gif.finish();
  return new Blob([gif.bytes()], { type: "image/gif" });
}
