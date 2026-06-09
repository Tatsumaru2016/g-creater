import { DEFAULT_FRAME_TAG, normalizeFrameTag } from "./frameMeta";
import type { Frame } from "../types";

/** Frame indices used for timeline preview playback. */
export function playbackFrameIndices(
  frames: Frame[],
  currentIndex: number,
  scopedToTag: boolean,
): number[] {
  const all = frames.map((_, i) => i);
  if (!scopedToTag || frames.length === 0) return all;

  const tag = normalizeFrameTag(frames[currentIndex]?.tag);
  if (tag === DEFAULT_FRAME_TAG) return all;

  return frames.reduce<number[]>((acc, f, i) => {
    if (normalizeFrameTag(f.tag) === tag) acc.push(i);
    return acc;
  }, []);
}
