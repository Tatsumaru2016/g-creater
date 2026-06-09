import { normalizeLayerRecord } from "./project";
import type { Frame, Layer, Project, Rgba } from "../types";

export const GCREAT_FILE_VERSION = 1 as const;
export const GCREAT_FILE_EXTENSION = ".gcreat";

export interface GcreatFileV1 {
  version: typeof GCREAT_FILE_VERSION;
  app: "dotcreater";
  savedAt: string;
  project: SerializedProject;
  playFps?: number;
}

interface SerializedLayer {
  id: string;
  name: string;
  nameCustomized?: boolean;
  autoNameIndex?: number;
  autoNamePreset?: Layer["autoNamePreset"];
  visible: boolean;
  opacity: number;
  blendMode: Layer["blendMode"];
  pixels: string;
  onionSkin?: boolean;
  reference?: boolean;
  partTag?: string;
}

interface SerializedFrame {
  id: string;
  name: string;
  layers: SerializedLayer[];
  pivotX?: number;
  pivotY?: number;
  tag?: string;
}

export interface SerializedProject {
  width: number;
  height: number;
  colorMode: Project["colorMode"];
  palette: Rgba[];
  activeColorIndex: number;
  primaryColor: Rgba;
  secondaryColor: Rgba;
  frames: SerializedFrame[];
  currentFrameIndex: number;
  activeLayerId: string;
  animationTagFps?: Record<string, number>;
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function serializeLayer(layer: Layer, expectedLen: number): SerializedLayer {
  if (layer.pixels.length !== expectedLen) {
    throw new Error("errors.projectInvalid");
  }
  return {
    id: layer.id,
    name: layer.name,
    nameCustomized: layer.nameCustomized,
    autoNameIndex: layer.autoNameIndex,
    autoNamePreset: layer.autoNamePreset,
    visible: layer.visible,
    opacity: layer.opacity,
    blendMode: layer.blendMode,
    pixels: bytesToBase64(new Uint8Array(layer.pixels.buffer)),
    ...(layer.onionSkin === false ? { onionSkin: false } : {}),
    ...(layer.reference ? { reference: true } : {}),
    ...(layer.partTag ? { partTag: layer.partTag } : {}),
  };
}

export function serializeProject(
  project: Project,
  playFps?: number,
): GcreatFileV1 {
  const expectedLen = project.width * project.height * 4;
  return {
    version: GCREAT_FILE_VERSION,
    app: "dotcreater",
    savedAt: new Date().toISOString(),
    project: {
      width: project.width,
      height: project.height,
      colorMode: project.colorMode,
      palette: project.palette.map((c) => ({ ...c })),
      activeColorIndex: project.activeColorIndex,
      primaryColor: { ...project.primaryColor },
      secondaryColor: { ...project.secondaryColor },
      frames: project.frames.map((frame) => {
        const row: SerializedFrame = {
          id: frame.id,
          name: frame.name,
          layers: frame.layers.map((l) => serializeLayer(l, expectedLen)),
        };
        if (frame.pivotX != null) row.pivotX = frame.pivotX;
        if (frame.pivotY != null) row.pivotY = frame.pivotY;
        if (frame.tag != null && frame.tag !== "") row.tag = frame.tag;
        return row;
      }),
      currentFrameIndex: project.currentFrameIndex,
      activeLayerId: project.activeLayerId,
      ...(project.animationTagFps &&
      Object.keys(project.animationTagFps).length > 0
        ? { animationTagFps: { ...project.animationTagFps } }
        : {}),
    },
    playFps,
  };
}

export function gcreatToBlob(data: GcreatFileV1): Blob {
  return new Blob([JSON.stringify(data)], {
    type: "application/vnd.dotcreater+json",
  });
}

export function parseGcreatJson(text: string): GcreatFileV1 {
  const parsed = JSON.parse(text) as GcreatFileV1;
  if (parsed?.version !== GCREAT_FILE_VERSION || parsed?.app !== "dotcreater") {
    throw new Error("errors.projectInvalid");
  }
  if (!parsed.project?.frames?.length) {
    throw new Error("errors.projectInvalid");
  }
  return parsed;
}

export function deserializeProject(file: GcreatFileV1): {
  project: Project;
  playFps?: number;
} {
  const sp = file.project;
  const expectedLen = sp.width * sp.height * 4;
  if (sp.width < 1 || sp.height < 1 || expectedLen <= 0) {
    throw new Error("errors.projectInvalid");
  }

  const frames: Frame[] = sp.frames.map((frame) => ({
    id: frame.id,
    name: frame.name,
    ...(frame.pivotX != null ? { pivotX: frame.pivotX } : {}),
    ...(frame.pivotY != null ? { pivotY: frame.pivotY } : {}),
    ...(frame.tag != null && frame.tag !== "" ? { tag: frame.tag } : {}),
    layers: frame.layers.map((layer) => {
      const raw = base64ToBytes(layer.pixels);
      if (raw.length !== expectedLen) {
        throw new Error("errors.projectInvalid");
      }
      return normalizeLayerRecord({
        id: layer.id,
        name: layer.name,
        nameCustomized: layer.nameCustomized,
        autoNameIndex: layer.autoNameIndex,
        autoNamePreset: layer.autoNamePreset,
        visible: layer.visible,
        opacity: layer.opacity,
        blendMode: layer.blendMode,
        pixels: new Uint8ClampedArray(raw.buffer, raw.byteOffset, raw.byteLength),
        ...(layer.onionSkin === false ? { onionSkin: false } : {}),
        ...(layer.reference ? { reference: true } : {}),
        ...(layer.partTag ? { partTag: layer.partTag } : {}),
      });
    }),
  }));

  const project: Project = {
    width: sp.width,
    height: sp.height,
    colorMode: sp.colorMode === "indexed" ? "indexed" : "rgba",
    palette: sp.palette,
    activeColorIndex: sp.activeColorIndex,
    primaryColor: sp.primaryColor,
    secondaryColor: sp.secondaryColor,
    frames,
    currentFrameIndex: Math.min(
      Math.max(0, sp.currentFrameIndex),
      frames.length - 1,
    ),
    activeLayerId: sp.activeLayerId,
    ...(sp.animationTagFps ? { animationTagFps: { ...sp.animationTagFps } } : {}),
  };

  const frame = frames[project.currentFrameIndex];
  if (!frame.layers.some((l) => l.id === project.activeLayerId)) {
    project.activeLayerId = frame.layers[0]?.id ?? project.activeLayerId;
  }

  return { project, playFps: file.playFps };
}
