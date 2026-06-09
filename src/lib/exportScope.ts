import { DEFAULT_FRAME_TAG, normalizeFrameTag } from "./frameMeta";
import type { Frame, Project } from "../types";

/** 0-based frame indices to include in an export. */
export function exportFrameIndices(
  frames: Frame[],
  currentIndex: number,
  currentTagOnly: boolean,
): number[] {
  const all = frames.map((_, i) => i);
  if (!currentTagOnly || frames.length === 0) return all;

  const tag = normalizeFrameTag(frames[currentIndex]?.tag);
  if (tag === DEFAULT_FRAME_TAG) return all;

  return frames.reduce<number[]>((acc, f, i) => {
    if (normalizeFrameTag(f.tag) === tag) acc.push(i);
    return acc;
  }, []);
}

export function currentAnimationTag(
  frames: Frame[],
  currentIndex: number,
): string {
  return normalizeFrameTag(frames[currentIndex]?.tag);
}

export function exportFpsForTag(
  project: Pick<Project, "animationTagFps">,
  tag: string,
  fallbackFps: number,
): number {
  const fps = project.animationTagFps?.[tag];
  if (fps == null) return fallbackFps;
  return Math.max(1, Math.min(60, fps));
}

export function suggestedGifFileName(tag: string, currentTagOnly: boolean): string {
  if (!currentTagOnly || tag === DEFAULT_FRAME_TAG) return "animation.gif";
  return `${tag}.gif`;
}

export function suggestedSpriteBundleName(
  tag: string,
  currentTagOnly: boolean,
): string {
  if (!currentTagOnly || tag === DEFAULT_FRAME_TAG) {
    return "spritesheet_bundle.zip";
  }
  return `spritesheet_${tag}.zip`;
}

export function suggestedFramesZipName(
  tag: string,
  width: number,
  height: number,
  currentTagOnly: boolean,
): string {
  if (!currentTagOnly || tag === DEFAULT_FRAME_TAG) {
    return `frames_${width}x${height}.zip`;
  }
  return `frames_${tag}_${width}x${height}.zip`;
}
