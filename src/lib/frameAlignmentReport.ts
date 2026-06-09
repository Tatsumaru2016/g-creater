import { layerBounds } from "./pixelGeometry";
import type { Frame, Project } from "../types";

export interface FrameAlignmentDelta {
  frameIndex: number;
  frameName: string;
  dx: number;
  dy: number;
  hasContent: boolean;
}

export function computeFrameAlignmentReport(
  project: Project,
  layerIndex: number,
): FrameAlignmentDelta[] {
  const { width, height, frames } = project;
  if (frames.length === 0) return [];

  const refLayer = frames[0].layers[layerIndex];
  if (!refLayer) return [];

  const refB = layerBounds(refLayer.pixels, width, height);
  const refCx = refB ? (refB.minX + refB.maxX) / 2 : width / 2;
  const refCy = refB ? (refB.minY + refB.maxY) / 2 : height / 2;

  return frames.map((f, frameIndex) => {
    const layer = f.layers[layerIndex];
    if (!layer) {
      return {
        frameIndex,
        frameName: f.name,
        dx: 0,
        dy: 0,
        hasContent: false,
      };
    }
    const b = layerBounds(layer.pixels, width, height);
    if (!b) {
      return {
        frameIndex,
        frameName: f.name,
        dx: 0,
        dy: 0,
        hasContent: false,
      };
    }
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    return {
      frameIndex,
      frameName: f.name,
      dx: Math.round(cx - refCx),
      dy: Math.round(cy - refCy),
      hasContent: true,
    };
  });
}

export function formatAlignmentReportLines(
  deltas: FrameAlignmentDelta[],
  t: (key: string, params?: Record<string, string | number>) => string,
): string[] {
  const lines: string[] = [t("timeline.alignReportTitle")];
  for (const d of deltas) {
    if (d.frameIndex === 0) {
      lines.push(t("timeline.alignReportRef", { name: d.frameName }));
      continue;
    }
    if (!d.hasContent) {
      lines.push(
        t("timeline.alignReportEmpty", {
          n: d.frameIndex + 1,
          name: d.frameName,
        }),
      );
      continue;
    }
    if (d.dx === 0 && d.dy === 0) {
      lines.push(
        t("timeline.alignReportOk", { n: d.frameIndex + 1, name: d.frameName }),
      );
    } else {
      lines.push(
        t("timeline.alignReportDelta", {
          n: d.frameIndex + 1,
          name: d.frameName,
          dx: d.dx,
          dy: d.dy,
        }),
      );
    }
  }
  return lines;
}
