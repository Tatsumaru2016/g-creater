import type { Frame, Layer, Project } from "../types";

export function getLayerById(
  frame: Frame,
  layerId: string,
): Layer | undefined {
  return frame.layers.find((l) => l.id === layerId);
}

export function isEditableLayer(layer: Layer | undefined): boolean {
  return !!layer && !layer.reference;
}

export function activeLayerEditable(project: Project): boolean {
  const frame = project.frames[project.currentFrameIndex];
  if (!frame) return false;
  return isEditableLayer(getLayerById(frame, project.activeLayerId));
}
