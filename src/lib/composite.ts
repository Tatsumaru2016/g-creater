import { createEmptyPixels } from "./color";
import { compositeLayerOnto } from "./layerBlend";
import type { Frame, Layer, LayerBlendMode } from "../types";

export interface CompositeFrameOptions {
  /** Skip layers with onionSkin === false (onion preview only) */
  forOnionSkin?: boolean;
}

export function compositeFrame(
  frame: Frame,
  width: number,
  height: number,
  options?: CompositeFrameOptions,
): Uint8ClampedArray {
  const out = createEmptyPixels(width, height);
  for (const layer of frame.layers) {
    if (!layer.visible) continue;
    if (options?.forOnionSkin && layer.onionSkin === false) continue;
    const mode: LayerBlendMode = layer.blendMode ?? "normal";
    compositeLayerOnto(
      out,
      layer.pixels,
      width,
      height,
      mode,
      layer.opacity,
    );
  }
  return out;
}

export function getActiveLayer(
  frame: Frame,
  layerId: string,
): Layer | undefined {
  return frame.layers.find((l) => l.id === layerId);
}
