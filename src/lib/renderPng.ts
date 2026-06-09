import { compositeFrame } from "./composite";
import type { Frame, Project } from "../types";
import { rgbaToPngBlob } from "./pixelsToBlob";
import { quantizeRgbaBufferToPalette } from "./selectionTransform";

export function renderFrameToPngBlob(
  frame: Frame,
  width: number,
  height: number,
  project?: Pick<Project, "colorMode" | "palette">,
): Promise<Blob> {
  let comp = compositeFrame(frame, width, height);
  if (project?.colorMode === "indexed") {
    comp = quantizeRgbaBufferToPalette(comp, project.palette);
  }
  return rgbaToPngBlob(comp, width, height);
}
