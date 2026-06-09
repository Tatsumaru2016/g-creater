import { cloneRgba } from "./color";
import type { Project, Rgba } from "../types";
import { pickNearestPaletteColor } from "./selectionTransform";

export function snapColorToProjectPalette(
  project: Project,
  color: Rgba,
): Rgba {
  if (project.colorMode !== "indexed") return cloneRgba(color);
  return pickNearestPaletteColor(color, project.palette);
}

export function snapColorForDraw(project: Project, color: Rgba): Rgba {
  return snapColorToProjectPalette(project, color);
}
