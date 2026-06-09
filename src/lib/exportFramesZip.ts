import JSZip from "jszip";

import type { Frame, Project } from "../types";
import { renderFrameToPngBlob } from "./renderPng";

function frameFileName(index: number, frameName: string): string {
  const safe = frameName.replace(/[<>:"/\\|?*]/g, "_").trim() || "frame";
  return `${String(index + 1).padStart(2, "0")}_${safe}.png`;
}

export async function buildAllFramesZipBlob(
  frames: Frame[],
  width: number,
  height: number,
  project?: Pick<Project, "colorMode" | "palette">,
): Promise<Blob> {
  if (frames.length === 0) {
    throw new Error("errors.gifNoFrames");
  }

  const zip = new JSZip();
  for (let i = 0; i < frames.length; i++) {
    const png = await renderFrameToPngBlob(frames[i], width, height, project);
    zip.file(frameFileName(i, frames[i].name), png);
  }
  return zip.generateAsync({ type: "blob" });
}
