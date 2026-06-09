import { createEmptyPixels } from "./color";

import { normalizeLayer } from "./layerName";

import type { Frame, Layer, Project } from "../types";

import { DEFAULT_PALETTE } from "./color";



let idCounter = 0;

export function uid(prefix = "id"): string {

  return `${prefix}_${++idCounter}_${Date.now().toString(36)}`;

}



export type CreateLayerSpec =

  | { autoNameIndex: number }

  | { preset: "flattened" }

  | { name: string; nameCustomized?: boolean };



export function createLayer(w: number, h: number, spec: CreateLayerSpec): Layer {

  const base: Layer = {

    id: uid("layer"),

    name: "",

    visible: true,

    opacity: 1,

    blendMode: "normal",

    pixels: createEmptyPixels(w, h),

  };



  if ("autoNameIndex" in spec) {

    return normalizeLayer({

      ...base,

      nameCustomized: false,

      autoNameIndex: spec.autoNameIndex,

      autoNamePreset: "indexed",

    });

  }



  if ("preset" in spec) {

    return normalizeLayer({

      ...base,

      nameCustomized: false,

      autoNamePreset: spec.preset,

    });

  }



  return normalizeLayer({

    ...base,

    name: spec.name,

    nameCustomized: spec.nameCustomized ?? true,

  });

}



export function normalizeLayerRecord(layer: Layer): Layer {

  return normalizeLayer(layer);

}



export function createFrame(w: number, h: number, name: string): Frame {

  return {

    id: uid("frame"),

    name,

    layers: [createLayer(w, h, { autoNameIndex: 1 })],

  };

}



export function createFrameFromPixels(

  w: number,

  h: number,

  name: string,

  pixels: Uint8ClampedArray,

): Frame {

  const layer = createLayer(w, h, { autoNameIndex: 1 });

  layer.pixels = new Uint8ClampedArray(pixels);

  return {

    id: uid("frame"),

    name,

    layers: [layer],

  };

}



export function createProject(

  width = 32,

  height = 32,

  names?: { frame: string },

): Project {

  const frame = createFrame(width, height, names?.frame ?? "Frame 1");

  return {

    width,

    height,

    colorMode: "rgba",

    palette: [...DEFAULT_PALETTE],

    activeColorIndex: 1,

    primaryColor: { ...DEFAULT_PALETTE[1] },

    secondaryColor: { r: 255, g: 255, b: 255, a: 255 },

    frames: [frame],

    currentFrameIndex: 0,

    activeLayerId: frame.layers[0].id,

  };

}



export function cloneLayer(layer: Layer): Layer {

  return normalizeLayer({

    ...layer,

    id: uid("layer"),

    pixels: new Uint8ClampedArray(layer.pixels),

  });

}



export function cloneFrame(frame: Frame): Frame {

  return {

    ...frame,

    id: uid("frame"),

    layers: frame.layers.map(cloneLayer),

  };

}

