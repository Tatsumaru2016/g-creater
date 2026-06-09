import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { t } from "../i18n/runtime";
import { paintTargets, type BrushSize, type SymmetryMode } from "../lib/brush";
import { snapColorForDraw } from "../lib/indexedColor";
import { notifyError, notifySuccess } from "../lib/notify";
import {
  cloneFrame,
  cloneLayer,
  createLayer,
  createProject,
  uid,
} from "../lib/project";
import {
  clampChannel,
  clonePixels,
  cloneRgba,
  colorsEqual,
  createEmptyPixels,
  getPixel,
  setPixel,
  TRANSPARENT,
} from "../lib/color";
import { isValidCanvasSize } from "../lib/canvasSizes";
import {
  settleCanvasViewportLayout,
  syncMainCanvasSizeFromStore,
} from "../lib/canvasDisplay";
import { flushCanvasRedraw, flushRulerRedraw } from "../lib/canvasRenderer";
import {
  autoZoomForCanvas,
  clampZoom,
  nudgeZoomValue,
  zoomToFitViewport,
} from "../lib/canvasZoom";
import { compositeFrame } from "../lib/composite";
import { compositeLayerOnto } from "../lib/layerBlend";
import { drawLine, floodFill } from "../lib/floodFill";
import { drawShape } from "../lib/drawShapes";
import {
  flipBufferHorizontal,
  flipBufferVertical,
  flipLayerRegionHorizontal,
  flipLayerRegionVertical,
} from "../lib/flipPixels";
import {
  buildFolderImportPreview,
  type FolderImportEntry,
} from "../lib/folderImport";
import { isFrameEmpty } from "../lib/imageFiles";
import { parseGplPalette } from "../lib/gplPalette";
import { buildSpriteSheetZipBlob } from "../lib/spriteSheetBundle";
import { resolveLocale } from "../i18n/runtime";
import {
  loadImageScaledToCanvas,
  resolvePixelBufferSize,
  scalePixelsToSize,
} from "../lib/importImage";
import { applyAiCorrection as runAiCorrection } from "../lib/aiCorrections/corrections";
import type { AiCorrectionId } from "../lib/aiCorrections/types";
import { createFrameFromPixels } from "../lib/project";
import { useAiCorrectionStore } from "./aiCorrectionStore";
import {
  readImageFromSystemClipboard,
  readInternalClip,
  writeInternalClip,
  writeSelectionToSystemClipboard,
} from "../lib/clipboard";
import { pasteSelectionAnchor } from "../lib/pastePlacement";
import {
  clearLayerRect,
  rotateBuffer90CCW,
  rotateBuffer90CW,
  scaleBufferNearest,
  stampBufferOnLayer,
} from "../lib/selectionTransform";
import { buildAllFramesZipBlob } from "../lib/exportFramesZip";
import { deserializeProject } from "../lib/projectFile";
import {
  clearProjectAutosave,
  readGcreatFile,
  writeProjectAutosave,
} from "../lib/projectAutosave";
import {
  loadPersistedGcreatHandle,
  persistGcreatHandle,
  saveGcreatProject,
} from "../lib/projectFileSave";
import {
  downloadTextFile,
  persistSaveHandle,
  SaveCancelledError,
  saveBlobAs,
  savePngBlob,
} from "../lib/pngFileSave";
import { rgbaToPngBlob } from "../lib/pixelsToBlob";
import { renderProjectToGifBlob, type GifExportOptions } from "../lib/renderGif";
import { renderFrameToPngBlob } from "../lib/renderPng";
import {
  normalizeFrameTag,
  pivotForPreset,
  type FramePivotPreset,
} from "../lib/frameMeta";
import {
  buildAsepriteSheetJson,
  buildGodotSpriteJson,
  buildUnitySpriteJson,
} from "../lib/gameExport";
import {
  computeFrameAlignmentReport,
  type FrameAlignmentDelta,
} from "../lib/frameAlignmentReport";
import { useLocaleStore } from "./localeStore";
import { layerBounds, shiftPixels } from "../lib/pixelGeometry";
import { loadExportPrefs } from "../lib/exportPrefs";
import { buildAllTagsExportZip } from "../lib/exportTagBatch";
import {
  renderSpriteSheetPixels,
  type SpriteSheetExportRequest,
} from "../lib/spriteSheet";
import {
  gateAllTagsZip,
  gateExport,
  gateFrameAdd,
  gateFolderImport,
  gateLayerAdd,
  gateOpenProject,
  gateSave,
  gateSuspended,
  applyTierCanvasClamp,
  gateCanvasSize,
} from "../lib/featureGate";
import { activeLayerEditable } from "../lib/layerEdit";
import {
  applyPressureToColor,
  pressureStrength,
} from "../lib/penPressure";
import { useDrawingPrefsStore } from "./drawingPrefsStore";
import type { BrushSize } from "../lib/brush";
import { seamIssuesForFrame } from "../lib/tileSeam";
import type {
  EditorSnapshot,
  Frame,
  Layer,
  LayerBlendMode,
  Project,
  Rgba,
  Selection,
  ShapeKind,
  ToolId,
} from "../types";

const MAX_HISTORY = 50;

export type ColorSlot = "primary" | "secondary";

export interface EditorState {
  project: Project;
  activeColorSlot: ColorSlot;
  tool: ToolId;
  brushSize: BrushSize;
  symmetryMode: SymmetryMode;
  /** カラーピッカー終了時に戻す描画ツール */
  toolBeforeColor: ToolId;
  zoom: number;
  panX: number;
  panY: number;
  showGrid: boolean;
  showRulerX: boolean;
  showRulerY: boolean;
  cursorPosition: { x: number; y: number } | null;
  showPreview100: boolean;
  previewPosition: { x: number; y: number } | null;
  colorPreviewPosition: { x: number; y: number } | null;
  aiCorrectionPanelPosition: { x: number; y: number } | null;
  layersPanelPosition: { x: number; y: number } | null;
  layersPanelSize: { width: number; height: number } | null;
  palettePanelPosition: { x: number; y: number } | null;
  palettePanelSize: { width: number; height: number } | null;
  onionSkin: boolean;
  onionBefore: number;
  onionAfter: number;
  /** 0.1–0.9 base alpha for nearest onion frame */
  onionOpacity: number;
  flipViewH: boolean;
  flipViewV: boolean;
  selection: Selection | null;
  aiCorrectionPreview: {
    previewLayerId: string;
    targetLayerId: string;
    frameIndex: number;
  } | null;
  lineStart: { x: number; y: number } | null;
  shapeKind: ShapeKind;
  shapeStart: { x: number; y: number } | null;
  /** Quadratic bezier: up to 3 clicks (anchor, control, end) */
  bezierDraft: { x: number; y: number }[];
  history: EditorSnapshot[];
  historyIndex: number;
  /** Last history index considered saved to disk (project file). */
  savedHistoryIndex: number;
  isPlaying: boolean;
  /** When true, preview play loops frames sharing the current animation tag. */
  playScopedToTag: boolean;
  /** Highlight canvas edges for tile seam editing */
  tileEdgeHighlight: boolean;
  playFps: number;
  pngSaveHandle: FileSystemFileHandle | null;
  pngSaveFileName: string | null;
  gcreatSaveHandle: FileSystemFileHandle | null;
  gcreatSaveFileName: string | null;
  /** Bumped on canvas dimension changes so views redraw without user input. */
  canvasRevision: number;
  /** Bumped when zoom changes so the canvas redraws immediately. */
  zoomRevision: number;

  setTool: (tool: ToolId) => void;
  setBrushSize: (size: BrushSize) => void;
  setSymmetryMode: (mode: SymmetryMode) => void;
  setZoom: (z: number) => void;
  nudgeZoom: (delta: number) => void;
  fitCanvasToView: () => void;
  invalidateCanvasView: () => void;
  setPan: (x: number, y: number) => void;
  toggleGrid: () => void;
  toggleRulerX: () => void;
  toggleRulerY: () => void;
  setCursorPosition: (pos: { x: number; y: number } | null) => void;
  togglePreview100: () => void;
  setPreviewPosition: (pos: { x: number; y: number }) => void;
  resetPreviewPosition: () => void;
  setColorPreviewPosition: (pos: { x: number; y: number }) => void;
  resetColorPreviewPosition: () => void;
  setAiCorrectionPanelPosition: (pos: { x: number; y: number }) => void;
  resetAiCorrectionPanelPosition: () => void;
  setLayersPanelPosition: (pos: { x: number; y: number }) => void;
  resetLayersPanelPosition: () => void;
  setLayersPanelSize: (size: { width: number; height: number }) => void;
  resetLayersPanelSize: () => void;
  setPalettePanelPosition: (pos: { x: number; y: number }) => void;
  resetPalettePanelPosition: () => void;
  setPalettePanelSize: (size: { width: number; height: number }) => void;
  resetPalettePanelSize: () => void;
  toggleOnionSkin: () => void;
  setOnionRange: (before: number, after: number) => void;
  setOnionOpacity: (opacity: number) => void;
  importPaletteFromGpl: (file: File) => Promise<void>;
  toggleFlipH: () => void;
  toggleFlipV: () => void;
  setPrimaryColor: (c: Rgba) => void;
  setSecondaryColor: (c: Rgba) => void;
  setActiveColorSlot: (slot: ColorSlot) => void;
  assignColor: (c: Rgba, slot?: ColorSlot) => void;
  setColorChannel: (channel: keyof Rgba, value: number) => void;
  setTransparent: () => void;
  swapColors: () => void;
  resetColorDefaults: () => void;
  colorSampleArmed: boolean;
  setColorSampleArmed: (armed: boolean) => void;
  getDrawColor: () => Rgba;
  setPaletteIndex: (i: number) => void;
  addPaletteColor: (c?: Rgba) => void;
  removePaletteColor: (i: number) => void;
  updatePaletteColor: (i: number, c: Rgba) => void;
  setColorMode: (mode: Project["colorMode"]) => void;
  newProject: (w: number, h: number) => void;
  replaceProject: (project: Project, playFps?: number) => void;
  importProjectFile: (file: File) => Promise<void>;
  saveProject: () => Promise<void>;
  saveProjectAs: () => Promise<void>;
  resizeCanvas: (
    w: number,
    h: number,
    options?: {
      recordHistory?: boolean;
      adjustZoom?: boolean;
      /** Scroll viewport to center canvas after resize (default: same as adjustZoom). */
      recenter?: boolean;
    },
  ) => void;
  importPngToActiveLayer: (file: File) => Promise<void>;
  /** Load folder images as timeline frames (append or fill from frame 1). */
  importImagesAsFrames: (
    files: File[],
    entries?: FolderImportEntry[],
  ) => Promise<{
    imported: number;
    startFrame: number;
    skippedSubfolder: number;
    skippedNonImage: number;
  }>;
  selectedFrameIndices: number[];
  frameSelectAnchor: number;
  selectFrame: (
    index: number,
    opts?: { ctrlKey?: boolean; shiftKey?: boolean },
  ) => void;
  nudgeCurrentFrame: (delta: -1 | 1) => void;
  clearFrameMultiSelect: () => void;
  applyTagToSelectedFrames: (tag: string) => void;
  setAnimationTagFps: (tag: string, fps: number) => void;
  reorderFrame: (fromIndex: number, toIndex: number) => void;
  alignmentReportOpen: boolean;
  alignmentReportDeltas: FrameAlignmentDelta[] | null;
  setAlignmentReportOpen: (open: boolean) => void;
  alignMisalignedFramesToActiveLayer: () => void;
  setFrame: (index: number) => void;
  setFrameMeta: (patch: {
    name?: string;
    tag?: string;
    pivotX?: number;
    pivotY?: number;
  }) => void;
  applyFramePivotPreset: (preset: FramePivotPreset) => void;
  applyPivotPresetToAllFrames: (preset: FramePivotPreset) => void;
  alignAllFramesToActiveLayer: () => void;
  reportFrameAlignment: () => void;
  addFrame: () => void;
  duplicateFrame: () => void;
  deleteFrame: () => void;
  setActiveLayer: (id: string) => void;
  addLayer: () => void;
  deleteLayer: () => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerOnionSkin: (layerId: string) => void;
  toggleLayerReference: (layerId: string) => void;
  importPngAsReferenceLayer: (file: File) => Promise<void>;
  copyPreviousFrameToActiveLayer: () => void;
  /** Copy active reference layer pixels to the same layer id on every frame */
  applyReferenceLayerToAllFrames: (layerId?: string) => void;
  syncPartLayerToAllFrames: (layerId?: string) => void;
  addBezierPoint: (x: number, y: number) => void;
  clearBezierDraft: () => void;
  importGeneratedImage: (blob: Blob) => Promise<void>;
  openPopoutPreview: () => void;
  setLayerOpacity: (id: string, opacity: number) => void;
  setLayerBlendMode: (id: string, mode: LayerBlendMode) => void;
  mergeLayerDown: () => void;
  flattenLayers: () => void;
  moveLayer: (id: string, dir: -1 | 1) => void;
  /** 表示順（上＝前面）でレイヤーを並べ替え */
  reorderLayer: (layerId: string, targetDisplayIndex: number) => void;
  renameLayer: (id: string, name: string) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  paintPixel: (x: number, y: number, color: Rgba, pressure?: number) => void;
  erasePixel: (x: number, y: number, pressure?: number) => void;
  fillAt: (x: number, y: number, color: Rgba) => void;
  pickColor: (x: number, y: number) => Rgba | null;
  setShapeKind: (kind: ShapeKind) => void;
  startLine: (x: number, y: number) => void;
  commitLine: (x: number, y: number, color: Rgba) => void;
  startShape: (x: number, y: number) => void;
  commitShape: (x: number, y: number, color: Rgba) => void;
  clearSelection: () => void;
  selectAll: () => void;
  setSelectionRect: (x: number, y: number, w: number, h: number) => void;
  cutSelection: () => Promise<void>;
  deleteSelection: () => void;
  copySelectionToClipboard: () => Promise<void>;
  pasteFromClipboard: () => Promise<void>;
  pasteFromBuffer: (buffer: Uint8ClampedArray, w: number, h: number) => void;
  commitSelection: () => void;
  moveSelection: (dx: number, dy: number) => void;
  flipSelectionHorizontal: () => void;
  flipSelectionVertical: () => void;
  rotateSelection90CW: () => void;
  rotateSelection90CCW: () => void;
  scaleSelectionUp: () => void;
  scaleSelectionDown: () => void;
  commitAiCorrectionPreview: () => void;
  cancelAiCorrectionPreview: () => void;
  stampPixels: (
    src: Uint8ClampedArray,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
  ) => void;
  applyAiCorrection: (id: AiCorrectionId) => void;
  beginAiCorrectionPreview: (
    previewPixels: Uint8ClampedArray,
    targetLayerId: string,
  ) => void;
  exportPng: () => Promise<void>;
  exportPngSaveAs: () => Promise<void>;
  exportGif: (options?: GifExportOptions) => Promise<void>;
  exportSpriteSheet: (options: SpriteSheetExportRequest) => Promise<void>;
  exportSpriteSheetBundle: (
    options: SpriteSheetExportRequest,
  ) => Promise<void>;
  exportAllFramesZip: (options?: {
    frameIndices?: number[];
    fileName?: string;
  }) => Promise<void>;
  exportAllTagsBundle: (options?: {
    includeGif?: boolean;
    includeSpriteBundle?: boolean;
  }) => Promise<void>;
  toggleTileEdgeHighlight: () => void;
  checkTileSeam: () => void;
  applyTileSeamFix: () => void;
  setPlaying: (v: boolean) => void;
  setPlayFps: (fps: number) => void;
  togglePlayScopedToTag: () => void;
}

function snapshot(state: EditorState): EditorSnapshot {
  const p = state.project;
  return {
    width: p.width,
    height: p.height,
    frames: p.frames.map((f) => cloneFrame(f)),
    currentFrameIndex: p.currentFrameIndex,
    activeLayerId: p.activeLayerId,
  };
}

function applySnapshot(project: Project, snap: EditorSnapshot): Project {
  return {
    ...project,
    width: snap.width,
    height: snap.height,
    frames: snap.frames,
    currentFrameIndex: snap.currentFrameIndex,
    activeLayerId: snap.activeLayerId,
  };
}

function layerPixelsMismatch(project: Project): boolean {
  const expected = project.width * project.height * 4;
  return project.frames.some((f) =>
    f.layers.some((l) => l.pixels.length !== expected),
  );
}

function currentFrame(p: Project): Frame {
  return p.frames[p.currentFrameIndex];
}

function activeLayerPixels(
  p: Project,
): { layerId: string; pixels: Uint8ClampedArray } | null {
  const frame = currentFrame(p);
  const layer = frame.layers.find((l) => l.id === p.activeLayerId);
  if (!layer || layer.reference) return null;
  return { layerId: layer.id, pixels: layer.pixels };
}

function updateActiveLayerPixels(
  project: Project,
  update: (pixels: Uint8ClampedArray, w: number, h: number) => void,
): Project {
  const fi = project.currentFrameIndex;
  const frame = project.frames[fi];
  const li = frame.layers.findIndex((l) => l.id === project.activeLayerId);
  if (li < 0) return project;
  const layer = frame.layers[li];
  const pixels = clonePixels(layer.pixels);
  update(pixels, project.width, project.height);
  const layers = frame.layers.map((l, i) =>
    i === li ? { ...l, pixels } : l,
  );
  const frames = project.frames.map((f, i) =>
    i === fi ? { ...f, layers } : f,
  );
  return { ...project, frames };
}


function interpolatePixels(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8ClampedArray {
  const out = createEmptyPixels(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const aa = a[i + 3];
      const ba = b[i + 3];
      if (aa === 0 && ba === 0) continue;
      if (aa === 0) {
        out[i] = b[i];
        out[i + 1] = b[i + 1];
        out[i + 2] = b[i + 2];
        out[i + 3] = b[i + 3];
        continue;
      }
      if (ba === 0) {
        out[i] = a[i];
        out[i + 1] = a[i + 1];
        out[i + 2] = a[i + 2];
        out[i + 3] = a[i + 3];
        continue;
      }
      out[i] = Math.round((a[i] + b[i]) / 2);
      out[i + 1] = Math.round((a[i + 1] + b[i + 1]) / 2);
      out[i + 2] = Math.round((a[i + 2] + b[i + 2]) / 2);
      out[i + 3] = Math.round((aa + ba) / 2);
    }
  }
  return out;
}

function syncPrimaryToPalette(project: Project, c: Rgba): Project {
  const palette = project.palette.map((col, j) =>
    j === project.activeColorIndex ? cloneRgba(c) : col,
  );
  return { ...project, palette, primaryColor: cloneRgba(c) };
}

function defaultProjectNames() {
  return {
    frame: t("defaults.frame", { n: 1 }),
  };
}

function cloneProject(project: Project): Project {
  return {
    ...project,
    palette: project.palette.map((c) => cloneRgba(c)),
    primaryColor: cloneRgba(project.primaryColor),
    secondaryColor: cloneRgba(project.secondaryColor),
    frames: project.frames.map((f) => cloneFrame(f)),
  };
}

function applyProjectToEditor(
  set: (partial: Partial<EditorState>) => void,
  get: () => EditorState,
  project: Project,
  playFps?: number,
) {
  const cloned = cloneProject(project);
  const snap: EditorSnapshot = {
    width: cloned.width,
    height: cloned.height,
    frames: cloned.frames.map((f) => cloneFrame(f)),
    currentFrameIndex: cloned.currentFrameIndex,
    activeLayerId: cloned.activeLayerId,
  };
  set({
    project: cloned,
    history: [snap],
    historyIndex: 0,
    savedHistoryIndex: 0,
    selection: null,
    aiCorrectionPreview: null,
    lineStart: null,
    shapeStart: null,
    zoom: autoZoomForCanvas(cloned.width, cloned.height),
    ...(playFps != null ? { playFps } : {}),
    canvasRevision: get().canvasRevision + 1,
  });
  syncMainCanvasSizeFromStore();
  flushCanvasRedraw();
  flushRulerRedraw();
  queueMicrotask(() => settleCanvasViewportLayout(true));
}

export const useEditorStore = create<EditorState>()(
  subscribeWithSelector((set, get) => ({
  project: createProject(32, 32, defaultProjectNames()),
  activeColorSlot: "primary",
  tool: "pen",
  brushSize: 1,
  symmetryMode: "off",
  toolBeforeColor: "pen",
  zoom: 16,
  panX: 0,
  panY: 0,
  showGrid: true,
  showRulerX: true,
  showRulerY: true,
  cursorPosition: null,
  showPreview100: true,
  previewPosition: null,
  colorPreviewPosition: null,
  aiCorrectionPanelPosition: null,
  layersPanelPosition: null,
  layersPanelSize: null,
  palettePanelPosition: null,
  palettePanelSize: null,
  onionSkin: true,
  onionBefore: 1,
  onionAfter: 1,
  onionOpacity: 0.35,
  flipViewH: false,
  flipViewV: false,
  selection: null,
  aiCorrectionPreview: null,
  lineStart: null,
  shapeKind: "line",
  shapeStart: null,
  bezierDraft: [],
  history: [],
  historyIndex: -1,
  savedHistoryIndex: 0,
  isPlaying: false,
  playScopedToTag: true,
  tileEdgeHighlight: false,
  playFps: 8,
  pngSaveHandle: null,
  pngSaveFileName: null,
  gcreatSaveHandle: null,
  gcreatSaveFileName: null,
  canvasRevision: 0,
  zoomRevision: 0,
  colorSampleArmed: false,
  selectedFrameIndices: [0],
  frameSelectAnchor: 0,
  alignmentReportOpen: false,
  alignmentReportDeltas: null,

  setTool: (tool) =>
    set((s) => {
      const wasColor = s.tool === "color";
      const isColor = tool === "color";
      const clearSelection = !isColor && tool !== "move";
      return {
        tool,
        toolBeforeColor:
          isColor && !wasColor ? s.tool : s.toolBeforeColor,
        selection: clearSelection ? null : s.selection,
        lineStart: null,
        shapeStart: null,
        colorSampleArmed: isColor
          ? wasColor
            ? s.colorSampleArmed
            : true
          : false,
      };
    }),

  setColorSampleArmed: (colorSampleArmed) => set({ colorSampleArmed }),

  invalidateCanvasView: () => {
    set((s) => ({
      canvasRevision: s.canvasRevision + 1,
      zoomRevision: s.zoomRevision + 1,
    }));
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
  },

  setZoom: (zoom) => {
    set((s) => {
      const next = clampZoom(zoom);
      if (next === s.zoom) return s;
      return { zoom: next, zoomRevision: s.zoomRevision + 1 };
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    flushRulerRedraw();
  },
  nudgeZoom: (delta) => {
    set((s) => {
      const next = nudgeZoomValue(s.zoom, delta);
      if (next === s.zoom) return s;
      return { zoom: next, zoomRevision: s.zoomRevision + 1 };
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    flushRulerRedraw();
  },
  fitCanvasToView: () => {
    set((s) => {
      const { width, height } = s.project;
      const viewport = document.querySelector<HTMLElement>(".canvas-viewport");
      let nextZoom = autoZoomForCanvas(width, height);
      if (viewport) {
        const rect = viewport.getBoundingClientRect();
        const padding = 96;
        nextZoom = zoomToFitViewport(
          width,
          height,
          rect.width,
          rect.height,
          padding,
        );
      }
      const unchanged =
        nextZoom === s.zoom && s.panX === 0 && s.panY === 0;
      if (unchanged) return s;
      return {
        zoom: nextZoom,
        panX: 0,
        panY: 0,
        zoomRevision: s.zoomRevision + 1,
      };
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    queueMicrotask(() => settleCanvasViewportLayout(true));
  },
  setPan: (panX, panY) => set({ panX, panY }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleRulerX: () => {
    set((s) => ({ showRulerX: !s.showRulerX }));
    queueMicrotask(() => settleCanvasViewportLayout(true));
  },
  toggleRulerY: () => {
    set((s) => ({ showRulerY: !s.showRulerY }));
    queueMicrotask(() => settleCanvasViewportLayout(true));
  },
  setCursorPosition: (cursorPosition) => set({ cursorPosition }),
  togglePreview100: () => set((s) => ({ showPreview100: !s.showPreview100 })),
  setPreviewPosition: (previewPosition) => set({ previewPosition }),
  resetPreviewPosition: () => set({ previewPosition: null }),
  setColorPreviewPosition: (colorPreviewPosition) => set({ colorPreviewPosition }),
  resetColorPreviewPosition: () => set({ colorPreviewPosition: null }),
  setAiCorrectionPanelPosition: (aiCorrectionPanelPosition) =>
    set({ aiCorrectionPanelPosition }),
  resetAiCorrectionPanelPosition: () => set({ aiCorrectionPanelPosition: null }),
  setLayersPanelPosition: (layersPanelPosition) => set({ layersPanelPosition }),
  resetLayersPanelPosition: () => set({ layersPanelPosition: null }),
  setLayersPanelSize: (layersPanelSize) => set({ layersPanelSize }),
  resetLayersPanelSize: () => set({ layersPanelSize: null }),
  setPalettePanelPosition: (palettePanelPosition) => set({ palettePanelPosition }),
  resetPalettePanelPosition: () => set({ palettePanelPosition: null }),
  setPalettePanelSize: (palettePanelSize) => set({ palettePanelSize }),
  resetPalettePanelSize: () => set({ palettePanelSize: null }),
  toggleOnionSkin: () => set((s) => ({ onionSkin: !s.onionSkin })),
  setOnionRange: (onionBefore, onionAfter) =>
    set({
      onionBefore: Math.max(0, Math.min(5, onionBefore)),
      onionAfter: Math.max(0, Math.min(5, onionAfter)),
    }),
  setOnionOpacity: (onionOpacity) =>
    set({ onionOpacity: Math.max(0.1, Math.min(0.9, onionOpacity)) }),

  importPaletteFromGpl: async (file) => {
    try {
      const text = await file.text();
      const colors = parseGplPalette(text);
      if (colors.length === 0) {
        notifyError(new Error("errors.gplEmpty"));
        return;
      }
      get().pushHistory();
      set((s) => ({
        project: {
          ...s.project,
          palette: colors,
          activeColorIndex: Math.min(
            s.project.activeColorIndex,
            colors.length - 1,
          ),
          primaryColor: cloneRgba(colors[s.project.activeColorIndex] ?? colors[0]),
        },
      }));
      notifySuccess(t("palette.gplImported", { count: colors.length }));
    } catch {
      notifyError(new Error("errors.gplLoadFailed"));
    }
  },
  toggleFlipH: () => set((s) => ({ flipViewH: !s.flipViewH })),
  toggleFlipV: () => set((s) => ({ flipViewV: !s.flipViewV })),

  setPrimaryColor: (c) => get().assignColor(c, "primary"),

  setSecondaryColor: (c) => get().assignColor(c, "secondary"),

  setActiveColorSlot: (activeColorSlot) => set({ activeColorSlot }),

  assignColor: (c, slot) => {
    const target = slot ?? get().activeColorSlot;
    let color = cloneRgba(c);
    color.r = clampChannel(color.r);
    color.g = clampChannel(color.g);
    color.b = clampChannel(color.b);
    color.a = clampChannel(color.a);
    color = snapColorForDraw(get().project, color);
    set((s) => {
      if (target === "secondary") {
        return { project: { ...s.project, secondaryColor: color } };
      }
      return { project: syncPrimaryToPalette(s.project, color) };
    });
  },

  setColorChannel: (channel, value) => {
    const s = get();
    const base =
      s.activeColorSlot === "primary"
        ? s.project.primaryColor
        : s.project.secondaryColor;
    const next = { ...base, [channel]: clampChannel(value) };
    get().assignColor(next, s.activeColorSlot);
  },

  setTransparent: () => {
    const s = get();
    const base =
      s.activeColorSlot === "primary"
        ? s.project.primaryColor
        : s.project.secondaryColor;
    get().assignColor({ ...base, a: 0 }, s.activeColorSlot);
  },

  swapColors: () =>
    set((s) => {
      const primary = cloneRgba(s.project.secondaryColor);
      const secondary = cloneRgba(s.project.primaryColor);
      return {
        project: syncPrimaryToPalette(
          { ...s.project, secondaryColor: secondary },
          primary,
        ),
      };
    }),

  resetColorDefaults: () =>
    set((s) => ({
      activeColorSlot: "primary",
      project: syncPrimaryToPalette(
        {
          ...s.project,
          primaryColor: { r: 0, g: 0, b: 0, a: 255 },
          secondaryColor: { r: 255, g: 255, b: 255, a: 255 },
        },
        { r: 0, g: 0, b: 0, a: 255 },
      ),
    })),

  getDrawColor: () => {
    const s = get();
    const raw =
      s.activeColorSlot === "primary"
        ? s.project.primaryColor
        : s.project.secondaryColor;
    return snapColorForDraw(s.project, raw);
  },

  setPaletteIndex: (i) =>
    set((s) => {
      const palette = s.project.palette;
      const idx = Math.max(0, Math.min(palette.length - 1, i));
      return {
        activeColorSlot: "primary",
        project: {
          ...s.project,
          activeColorIndex: idx,
          primaryColor: cloneRgba(palette[idx]),
        },
      };
    }),

  addPaletteColor: (c) =>
    set((s) => {
      const color = c ?? cloneRgba(s.project.primaryColor);
      const palette = [...s.project.palette, color];
      return {
        project: {
          ...s.project,
          palette,
          activeColorIndex: palette.length - 1,
          primaryColor: cloneRgba(color),
        },
      };
    }),

  removePaletteColor: (i) =>
    set((s) => {
      if (s.project.palette.length <= 1) return s;
      const palette = s.project.palette.filter((_, j) => j !== i);
      const activeColorIndex = Math.min(
        s.project.activeColorIndex,
        palette.length - 1,
      );
      return {
        project: {
          ...s.project,
          palette,
          activeColorIndex,
          primaryColor: cloneRgba(palette[activeColorIndex]),
        },
      };
    }),

  updatePaletteColor: (i, c) =>
    set((s) => {
      const color = cloneRgba(c);
      const palette = s.project.palette.map((col, j) =>
        j === i ? color : col,
      );
      const next = { ...s.project, palette };
      if (i === s.project.activeColorIndex) {
        next.primaryColor = color;
      }
      return { project: next, activeColorSlot: "primary" as const };
    }),

  setColorMode: (colorMode) =>
    set((s) => {
      const project = { ...s.project, colorMode };
      if (colorMode === "indexed") {
        return {
          project: {
            ...project,
            primaryColor: snapColorForDraw(project, project.primaryColor),
            secondaryColor: snapColorForDraw(project, project.secondaryColor),
          },
        };
      }
      return { project };
    }),

  newProject: (width, height) => {
    const clamped = applyTierCanvasClamp(width, height);
    if (!gateCanvasSize(clamped.w, clamped.h)) return;
    const project = createProject(clamped.w, clamped.h, defaultProjectNames());
    const snap = {
      frames: project.frames.map((f) => cloneFrame(f)),
      currentFrameIndex: 0,
      activeLayerId: project.activeLayerId,
    };
    void persistSaveHandle(null);
    void persistGcreatHandle(null);
    void clearProjectAutosave();
    set({
      project,
      history: [snap],
      historyIndex: 0,
      savedHistoryIndex: 0,
      selection: null,
      lineStart: null,
      zoom: autoZoomForCanvas(width, height),
      pngSaveHandle: null,
      pngSaveFileName: null,
      gcreatSaveHandle: null,
      gcreatSaveFileName: null,
      canvasRevision: get().canvasRevision + 1,
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    queueMicrotask(() => settleCanvasViewportLayout(true));
  },

  replaceProject: (project, playFps) => {
    applyProjectToEditor(set, get, project, playFps);
    void writeProjectAutosave(get().project, get().playFps);
  },

  importProjectFile: async (file) => {
    if (!gateOpenProject()) return;
    const data = await readGcreatFile(file);
    const { project, playFps } = deserializeProject(data);
    get().replaceProject(project, playFps);
    set({
      gcreatSaveFileName: file.name,
      gcreatSaveHandle: null,
    });
  },

  saveProject: async () => {
    if (!gateSave()) return;
    const s = get();
    const p = s.project;
    const suggested =
      s.gcreatSaveFileName ??
      `project_${p.width}x${p.height}.gcreat`;
    try {
      const result = await saveGcreatProject(
        p,
        s.playFps,
        suggested,
        s.gcreatSaveHandle,
      );
      set({
        gcreatSaveHandle: result.handle,
        gcreatSaveFileName: result.fileName,
      });
      await writeProjectAutosave(p, s.playFps);
      set({ savedHistoryIndex: get().historyIndex });
      notifySuccess(t("project.savedToast", { file: result.fileName }));
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError((err));
    }
  },

  saveProjectAs: async () => {
    if (!gateSave()) return;
    const s = get();
    const p = s.project;
    const suggested =
      s.gcreatSaveFileName ??
      `project_${p.width}x${p.height}.gcreat`;
    try {
      const result = await saveGcreatProject(
        p,
        s.playFps,
        suggested,
        s.gcreatSaveHandle,
        { forcePicker: true },
      );
      set({
        gcreatSaveHandle: result.handle,
        gcreatSaveFileName: result.fileName,
      });
      await writeProjectAutosave(p, s.playFps);
      set({ savedHistoryIndex: get().historyIndex });
      notifySuccess(t("project.savedToast", { file: result.fileName }));
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError((err));
    }
  },

  resizeCanvas: (width, height, options) => {
    if (!isValidCanvasSize(width, height)) return;
    const clamped = applyTierCanvasClamp(width, height);
    if (!gateCanvasSize(clamped.w, clamped.h)) return;
    width = clamped.w;
    height = clamped.h;

    const p = get().project;
    const targetBytes = width * height * 4;
    const alreadyMatches =
      p.width === width &&
      p.height === height &&
      !layerPixelsMismatch(p) &&
      p.frames.every((f) =>
        f.layers.every((l) => l.pixels.length === targetBytes),
      );
    if (alreadyMatches) {
      syncMainCanvasSizeFromStore();
      flushCanvasRedraw();
      return;
    }

    // Single atomic update (history + pixels + metadata) so shrink 64→32 cannot half-apply.
    set((st) => {
      let history = st.history;
      let historyIndex = st.historyIndex;
      if (options?.recordHistory !== false) {
        const snap = snapshot(st);
        history = history.slice(0, historyIndex + 1);
        history.push(snap);
        if (history.length > MAX_HISTORY) {
          history = history.slice(-MAX_HISTORY);
        }
        historyIndex = history.length - 1;
      }

      const metaW = st.project.width;
      const metaH = st.project.height;
      const frames = st.project.frames.map((f) => ({
        ...f,
        layers: f.layers.map((l) => {
          const { w: srcW, h: srcH } = resolvePixelBufferSize(
            l.pixels,
            metaW,
            metaH,
          );
          return {
            ...l,
            pixels: scalePixelsToSize(l.pixels, srcW, srcH, width, height),
          };
        }),
      }));
      const zoom =
        options?.adjustZoom === false
          ? st.zoom
          : autoZoomForCanvas(width, height);
      const shouldRecenter =
        options?.recenter ?? options?.adjustZoom !== false;
      return {
        project: { ...st.project, width, height, frames },
        history,
        historyIndex,
        zoom,
        panX: shouldRecenter ? 0 : st.panX,
        panY: shouldRecenter ? 0 : st.panY,
        selection: null,
        canvasRevision: st.canvasRevision + 1,
        zoomRevision: st.zoomRevision + 1,
      };
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    const recenter = options?.recenter ?? options?.adjustZoom !== false;
    queueMicrotask(() => settleCanvasViewportLayout(recenter));
  },

  importPngToActiveLayer: async (file) => {
    const s = get();
    const p = s.project;
    if (!activeLayerEditable(p)) {
      throw new Error("errors.referenceLayerReadOnly");
    }
    let pixels: Uint8ClampedArray;
    try {
      pixels = await loadImageScaledToCanvas(file, p.width, p.height);
    } catch {
      throw new Error("errors.imageLoadFailed");
    }
    get().pushHistory();
    set((st) => {
      const idx = st.project.currentFrameIndex;
      const frames = st.project.frames.map((f, fi) => {
        if (fi !== idx) return f;
        return {
          ...f,
          layers: f.layers.map((l) =>
            l.id === st.project.activeLayerId
              ? { ...l, pixels: new Uint8ClampedArray(pixels) }
              : l,
          ),
        };
      });
      return {
        project: { ...st.project, frames },
        selection: null,
      };
    });
  },

  importImagesAsFrames: async (files, entries) => {
    const preview = entries
      ? {
          entries,
          skippedDeep: 0,
          skippedNonImage: 0,
          truncated: 0,
        }
      : buildFolderImportPreview(files);
    if (preview.entries.length === 0) {
      throw new Error("errors.folderNoImages");
    }
    if (!gateFolderImport(preview.entries.length)) return;

    const s = get();
    const { width, height } = s.project;
    const loaded: {
      name: string;
      tag?: string;
      pixels: Uint8ClampedArray;
    }[] = [];
    const skipped: string[] = [];

    for (const entry of preview.entries) {
      try {
        const pixels = await loadImageScaledToCanvas(entry.file, width, height);
        loaded.push({
          name: entry.displayName,
          tag: entry.tag !== "default" ? entry.tag : undefined,
          pixels,
        });
      } catch {
        skipped.push(entry.file.name);
      }
    }

    if (loaded.length === 0) {
      throw new Error("errors.imageLoadFailed");
    }

    get().pushHistory();

    let startFrame = 0;
    set((st) => {
      const p = st.project;
      let frames = [...p.frames];

      startFrame = frames.length;
      if (frames.length === 1 && isFrameEmpty(frames[0], width, height)) {
        startFrame = 0;
      }

      for (let i = 0; i < loaded.length; i++) {
        const { name, tag, pixels } = loaded[i];
        const idx = startFrame + i;
        const tagPatch = tag ? { tag: normalizeFrameTag(tag) } : {};
        if (idx < frames.length) {
          const frame = frames[idx];
          frames[idx] = {
            ...frame,
            name,
            ...tagPatch,
            layers: frame.layers.map((l, li) =>
              li === 0
                ? { ...l, pixels: new Uint8ClampedArray(pixels) }
                : l,
            ),
          };
        } else {
          const created = createFrameFromPixels(width, height, name, pixels);
          frames.push(tag ? { ...created, ...tagPatch } : created);
        }
      }

      const focusIndex = Math.min(startFrame, frames.length - 1);
      const focusFrame = frames[focusIndex];

      return {
        project: {
          ...p,
          frames,
          currentFrameIndex: focusIndex,
          activeLayerId: focusFrame.layers[0].id,
        },
        selection: null,
      };
    });

    if (skipped.length > 0) {
      console.warn("Skipped images:", skipped);
    }

    return {
      imported: loaded.length,
      startFrame,
      skippedSubfolder: preview.skippedDeep,
      skippedNonImage: preview.skippedNonImage,
    };
  },

  selectFrame: (index, opts) => {
    const s = get();
    if (s.isPlaying) set({ isPlaying: false });
    const max = s.project.frames.length - 1;
    const i = Math.max(0, Math.min(max, index));
    if (opts?.shiftKey) {
      const a = Math.min(s.frameSelectAnchor, i);
      const b = Math.max(s.frameSelectAnchor, i);
      const range = Array.from({ length: b - a + 1 }, (_, k) => a + k);
      set({
        project: { ...s.project, currentFrameIndex: i },
        selectedFrameIndices: range,
        selection: null,
      });
      return;
    }
    if (opts?.ctrlKey) {
      const cur = s.selectedFrameIndices;
      const has = cur.includes(i);
      const next = has ? cur.filter((x) => x !== i) : [...cur, i].sort((a, b) => a - b);
      set({
        project: { ...s.project, currentFrameIndex: i },
        selectedFrameIndices: next.length ? next : [i],
        frameSelectAnchor: i,
        selection: null,
      });
      return;
    }
    set({
      project: { ...s.project, currentFrameIndex: i },
      selectedFrameIndices: [i],
      frameSelectAnchor: i,
      selection: null,
    });
  },

  setFrame: (index) => get().selectFrame(index),

  nudgeCurrentFrame: (delta) => {
    const s = get();
    const n = s.project.frames.length;
    if (n === 0) return;
    const next = Math.max(
      0,
      Math.min(n - 1, s.project.currentFrameIndex + delta),
    );
    if (next !== s.project.currentFrameIndex) get().selectFrame(next);
  },

  clearFrameMultiSelect: () => {
    const i = get().project.currentFrameIndex;
    set({ selectedFrameIndices: [i], frameSelectAnchor: i });
  },

  applyTagToSelectedFrames: (tag) => {
    const normalized = normalizeFrameTag(tag);
    const indices =
      get().selectedFrameIndices.length > 0
        ? get().selectedFrameIndices
        : [get().project.currentFrameIndex];
    set((s) => {
      const p = s.project;
      const frames = p.frames.map((f, fi) =>
        indices.includes(fi) ? { ...f, tag: normalized } : f,
      );
      return { project: { ...p, frames } };
    });
  },

  setAnimationTagFps: (tag, fps) => {
    const name = normalizeFrameTag(tag);
    const value = Math.max(1, Math.min(60, Math.round(fps)));
    set((s) => {
      const p = s.project;
      const next = { ...(p.animationTagFps ?? {}), [name]: value };
      return { project: { ...p, animationTagFps: next } };
    });
  },

  reorderFrame: (fromIndex, toIndex) => {
    const s = get();
    const p = s.project;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= p.frames.length ||
      toIndex >= p.frames.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    get().pushHistory();
    set((st) => {
      const proj = st.project;
      const frames = [...proj.frames];
      const [item] = frames.splice(fromIndex, 1);
      frames.splice(toIndex, 0, item);
      let currentFrameIndex = proj.currentFrameIndex;
      if (currentFrameIndex === fromIndex) currentFrameIndex = toIndex;
      else if (fromIndex < currentFrameIndex && toIndex >= currentFrameIndex) {
        currentFrameIndex--;
      } else if (fromIndex > currentFrameIndex && toIndex <= currentFrameIndex) {
        currentFrameIndex++;
      }
      const remap = (i: number) => {
        if (i === fromIndex) return toIndex;
        if (fromIndex < toIndex) {
          if (i > fromIndex && i <= toIndex) return i - 1;
        } else if (i >= toIndex && i < fromIndex) return i + 1;
        return i;
      };
      return {
        project: { ...proj, frames, currentFrameIndex },
        selectedFrameIndices: st.selectedFrameIndices.map(remap),
        frameSelectAnchor: remap(st.frameSelectAnchor),
      };
    });
  },

  setAlignmentReportOpen: (alignmentReportOpen) =>
    set({ alignmentReportOpen }),

  alignMisalignedFramesToActiveLayer: () => {
    const s = get();
    const p = s.project;
    if (p.frames.length < 2) return;
    const layerIdx = currentFrame(p).layers.findIndex(
      (l) => l.id === p.activeLayerId,
    );
    if (layerIdx < 0) return;
    const refLayer = p.frames[0].layers[layerIdx];
    const refB = layerBounds(refLayer.pixels, p.width, p.height);
    if (!refB) return;
    const refCx = (refB.minX + refB.maxX) / 2;
    const refCy = (refB.minY + refB.maxY) / 2;

    let changed = false;
    const frames = p.frames.map((f, fi) => {
      if (fi === 0) return f;
      const layer = f.layers[layerIdx];
      if (!layer) return f;
      const b = layerBounds(layer.pixels, p.width, p.height);
      if (!b) return f;
      const dx = Math.round(refCx - (b.minX + b.maxX) / 2);
      const dy = Math.round(refCy - (b.minY + b.maxY) / 2);
      if (dx === 0 && dy === 0) return f;
      changed = true;
      const layers = f.layers.map((l, li) =>
        li === layerIdx
          ? {
              ...l,
              pixels: shiftPixels(l.pixels, p.width, p.height, dx, dy),
            }
          : l,
      );
      return { ...f, layers };
    });
    if (!changed) return;
    get().pushHistory();
    set({ project: { ...p, frames } });
    get().reportFrameAlignment();
  },

  setFrameMeta: (patch) => {
    set((s) => {
      const p = s.project;
      const i = p.currentFrameIndex;
      const cur = p.frames[i];
      if (!cur) return s;
      const next: typeof cur = { ...cur, ...patch };
      if (patch.tag !== undefined) next.tag = normalizeFrameTag(patch.tag);
      if (patch.pivotX !== undefined) {
        next.pivotX = Math.max(0, Math.min(p.width - 1, Math.round(patch.pivotX)));
      }
      if (patch.pivotY !== undefined) {
        next.pivotY = Math.max(0, Math.min(p.height - 1, Math.round(patch.pivotY)));
      }
      const frames = p.frames.map((f, fi) => (fi === i ? next : f));
      return { project: { ...p, frames } };
    });
  },

  applyFramePivotPreset: (preset) => {
    const s = get();
    const p = s.project;
    const { pivotX, pivotY } = pivotForPreset(preset, p.width, p.height);
    get().setFrameMeta({ pivotX, pivotY });
  },

  applyPivotPresetToAllFrames: (preset) => {
    const s = get();
    const p = s.project;
    const { pivotX, pivotY } = pivotForPreset(preset, p.width, p.height);
    set({
      project: {
        ...p,
        frames: p.frames.map((f) => ({ ...f, pivotX, pivotY })),
      },
    });
  },

  reportFrameAlignment: () => {
    const s = get();
    const p = s.project;
    const layerIdx = currentFrame(p).layers.findIndex(
      (l) => l.id === p.activeLayerId,
    );
    if (layerIdx < 0) return;
    const deltas = computeFrameAlignmentReport(p, layerIdx);
    set({
      alignmentReportDeltas: deltas,
      alignmentReportOpen: true,
    });
  },

  alignAllFramesToActiveLayer: () => {
    const s = get();
    const p = s.project;
    if (p.frames.length < 2) return;
    const layerIdx = currentFrame(p).layers.findIndex(
      (l) => l.id === p.activeLayerId,
    );
    if (layerIdx < 0) return;
    const refLayer = p.frames[0].layers[layerIdx];
    const refB = layerBounds(refLayer.pixels, p.width, p.height);
    if (!refB) return;
    const refCx = (refB.minX + refB.maxX) / 2;
    const refCy = (refB.minY + refB.maxY) / 2;

    let changed = false;
    const frames = p.frames.map((f, fi) => {
      if (fi === 0) return f;
      const layer = f.layers[layerIdx];
      if (!layer) return f;
      const b = layerBounds(layer.pixels, p.width, p.height);
      if (!b) return f;
      const dx = Math.round(refCx - (b.minX + b.maxX) / 2);
      const dy = Math.round(refCy - (b.minY + b.maxY) / 2);
      if (dx === 0 && dy === 0) return f;
      changed = true;
      const layers = f.layers.map((l, li) =>
        li === layerIdx
          ? {
              ...l,
              pixels: shiftPixels(l.pixels, p.width, p.height, dx, dy),
            }
          : l,
      );
      return { ...f, layers };
    });
    if (!changed) return;
    get().pushHistory();
    set({ project: { ...p, frames } });
  },

  addFrame: () => {
    if (!gateFrameAdd(get().project.frames.length)) return;
    get().pushHistory();
    set((s) => {
      const p = s.project;
      const f = cloneFrame(currentFrame(p));
      f.id = uid("frame");
      f.name = t("defaults.frame", { n: p.frames.length + 1 });
      f.layers = f.layers.map((l) => ({
        ...l,
        id: uid("layer"),
        pixels: createEmptyPixels(p.width, p.height),
      }));
      const frames = [...p.frames, f];
      return {
        project: {
          ...p,
          frames,
          currentFrameIndex: frames.length - 1,
          activeLayerId: f.layers[0].id,
        },
      };
    });
  },

  duplicateFrame: () => {
    get().pushHistory();
    set((s) => {
      const p = s.project;
      const dup = cloneFrame(currentFrame(p));
      dup.name = t("frame.copySuffix", { name: currentFrame(p).name });
      const frames = [...p.frames];
      frames.splice(p.currentFrameIndex + 1, 0, dup);
      return {
        project: {
          ...p,
          frames,
          currentFrameIndex: p.currentFrameIndex + 1,
          activeLayerId: dup.layers[0]?.id ?? p.activeLayerId,
        },
      };
    });
  },

  deleteFrame: () => {
    if (get().project.frames.length <= 1) return;
    get().pushHistory();
    set((s) => {
      const p = s.project;
      const frames = p.frames.filter((_, i) => i !== p.currentFrameIndex);
      const idx = Math.min(p.currentFrameIndex, frames.length - 1);
      return {
        project: {
          ...p,
          frames,
          currentFrameIndex: idx,
          activeLayerId: frames[idx].layers[0].id,
        },
      };
    });
  },

  setActiveLayer: (id) =>
    set((s) => ({ project: { ...s.project, activeLayerId: id } })),

  addLayer: () => {
    const fr = currentFrame(get().project);
    if (!gateLayerAdd(fr.layers.length)) return;
    get().pushHistory();
    set((s) => {
      const p = s.project;
      const frame = currentFrame(p);
      const layer = createLayer(p.width, p.height, {
        autoNameIndex: frame.layers.length + 1,
      });
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex
          ? { ...f, layers: [...f.layers, layer] }
          : f,
      );
      return {
        project: { ...p, frames, activeLayerId: layer.id },
      };
    });
  },

  deleteLayer: () => {
    const s = get();
    const frame = currentFrame(s.project);
    if (frame.layers.length <= 1) return;
    get().pushHistory();
    set((st) => {
      const p = st.project;
      const fr = currentFrame(p);
      const layers = fr.layers.filter((l) => l.id !== p.activeLayerId);
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex ? { ...f, layers } : f,
      );
      return {
        project: { ...p, frames, activeLayerId: layers[0].id },
      };
    });
  },

  toggleLayerOnionSkin: (layerId) => {
    set((s) => {
      const p = s.project;
      const fi = p.currentFrameIndex;
      const frames = p.frames.map((f, i) => {
        if (i !== fi) return f;
        return {
          ...f,
          layers: f.layers.map((l) =>
            l.id === layerId
              ? {
                  ...l,
                  onionSkin: l.onionSkin === false ? undefined : false,
                }
              : l,
          ),
        };
      });
      return { project: { ...p, frames } };
    });
  },

  toggleLayerReference: (layerId) => {
    set((s) => {
      const p = s.project;
      const fi = p.currentFrameIndex;
      const frames = p.frames.map((f, i) => {
        if (i !== fi) return f;
        return {
          ...f,
          layers: f.layers.map((l) =>
            l.id === layerId
              ? {
                  ...l,
                  reference: l.reference ? undefined : true,
                }
              : l,
          ),
        };
      });
      return { project: { ...p, frames } };
    });
  },

  importPngAsReferenceLayer: async (file) => {
    const s = get();
    const p = s.project;
    let pixels: Uint8ClampedArray;
    try {
      pixels = await loadImageScaledToCanvas(file, p.width, p.height);
    } catch {
      throw new Error("errors.imageLoadFailed");
    }
    get().pushHistory();
    set((st) => {
      const proj = st.project;
      const frame = currentFrame(proj);
      const layer = createLayer(proj.width, proj.height, {
        autoNameIndex: frame.layers.length + 1,
      });
      const refLayer: Layer = {
        ...layer,
        reference: true,
        pixels: new Uint8ClampedArray(pixels),
      };
      const frames = proj.frames.map((f, i) =>
        i === proj.currentFrameIndex
          ? { ...f, layers: [...f.layers, refLayer] }
          : f,
      );
      return {
        project: { ...proj, frames, activeLayerId: refLayer.id },
        selection: null,
      };
    });
  },

  copyPreviousFrameToActiveLayer: () => {
    const s = get();
    const p = s.project;
    const fi = p.currentFrameIndex;
    if (fi <= 0) return;
    const prev = p.frames[fi - 1];
    const curr = p.frames[fi];
    const layer = curr.layers.find((l) => l.id === p.activeLayerId);
    if (!layer || layer.reference) {
      notifyError(new Error("errors.referenceLayerReadOnly"));
      return;
    }
    const prevLayer = prev.layers.find((l) => l.id === p.activeLayerId);
    if (!prevLayer) return;
    s.pushHistory();
    set((st) => {
      const proj = st.project;
      const idx = proj.currentFrameIndex;
      const frames = proj.frames.map((f, i) => {
        if (i !== idx) return f;
        return {
          ...f,
          layers: f.layers.map((l) =>
            l.id === proj.activeLayerId
              ? { ...l, pixels: clonePixels(prevLayer.pixels) }
              : l,
          ),
        };
      });
      return {
        project: { ...proj, frames },
        canvasRevision: st.canvasRevision + 1,
      };
    });
  },

  applyReferenceLayerToAllFrames: (layerId) => {
    const s = get();
    const p = s.project;
    const id = layerId ?? p.activeLayerId;
    const fi = p.currentFrameIndex;
    const srcFrame = p.frames[fi];
    const srcLayer = srcFrame?.layers.find((l) => l.id === id);
    if (!srcLayer?.reference) {
      notifyError(new Error("errors.notReferenceLayer"));
      return;
    }
    s.pushHistory();
    const pixels = clonePixels(srcLayer.pixels);
    set((st) => {
      const proj = st.project;
      const frames = proj.frames.map((f) => {
        const li = f.layers.findIndex((l) => l.id === id);
        if (li >= 0) {
          const layers = f.layers.map((l, i) =>
            i === li
              ? {
                  ...l,
                  reference: true,
                  pixels: clonePixels(pixels),
                }
              : l,
          );
          return { ...f, layers };
        }
        const layer: Layer = {
          ...srcLayer,
          pixels: clonePixels(pixels),
        };
        return { ...f, layers: [...f.layers, layer] };
      });
      return {
        project: { ...proj, frames },
        canvasRevision: st.canvasRevision + 1,
      };
    });
    notifySuccess(t("layers.referenceAppliedAll"));
  },

  syncPartLayerToAllFrames: (layerId) => {
    if (!gateSuspended("partSyncAll")) return;
    const s = get();
    const p = s.project;
    const id = layerId ?? p.activeLayerId;
    const fi = p.currentFrameIndex;
    const srcLayer = p.frames[fi]?.layers.find((l) => l.id === id);
    if (!srcLayer || srcLayer.reference) return;
    s.pushHistory();
    const pixels = clonePixels(srcLayer.pixels);
    const partTag = srcLayer.partTag ?? srcLayer.name;
    set((st) => {
      const proj = st.project;
      const frames = proj.frames.map((f) => ({
        ...f,
        layers: f.layers.map((l) =>
          l.id === id ? { ...l, pixels: clonePixels(pixels), partTag } : l,
        ),
      }));
      return {
        project: { ...proj, frames },
        canvasRevision: st.canvasRevision + 1,
      };
    });
    notifySuccess(t("layers.partSyncedAll"));
  },

  addBezierPoint: (x, y) => {
    const s = get();
    const pts = [...s.bezierDraft, { x, y }];
    if (pts.length < 3) {
      set({ bezierDraft: pts, shapeStart: pts[0] ?? null });
      return;
    }
    const [p0, p1, p2] = pts;
    get().pushHistory();
    const raw =
      s.activeColorSlot === "secondary"
        ? s.project.secondaryColor
        : s.project.primaryColor;
    const draw = snapColorForDraw(s.project, raw);
    const p = s.project;
    if (!activeLayerPixels(p)) return;
    set((st) => ({
      project: updateActiveLayerPixels(st.project, (pixels, w, h) => {
        drawShape(pixels, w, h, "bezier", p0.x, p0.y, p1.x, p1.y, draw, p2.x, p2.y);
      }),
      bezierDraft: [],
      shapeStart: null,
    }));
  },

  clearBezierDraft: () => set({ bezierDraft: [], shapeStart: null }),

  importGeneratedImage: async (blob) => {
    if (!gateSuspended("aiGenerate")) return;
    const file = new File([blob], "generated.png", { type: "image/png" });
    await get().importPngAsReferenceLayer(file);
  },

  openPopoutPreview: () => {
    if (!gateSuspended("popoutPreview")) return;
    const url = new URL(window.location.href);
    url.searchParams.set("popout", "preview");
    window.open(
      url.toString(),
      "gcreater-preview",
      "noopener,width=380,height=440",
    );
  },

  toggleLayerVisibility: (id) =>
    set((s) => {
      const p = s.project;
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex
          ? {
              ...f,
              layers: f.layers.map((l) =>
                l.id === id ? { ...l, visible: !l.visible } : l,
              ),
            }
          : f,
      );
      return { project: { ...p, frames } };
    }),

  setLayerOpacity: (id, opacity) =>
    set((s) => {
      const p = s.project;
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex
          ? {
              ...f,
              layers: f.layers.map((l) =>
                l.id === id ? { ...l, opacity } : l,
              ),
            }
          : f,
      );
      return { project: { ...p, frames } };
    }),

  setLayerBlendMode: (id, blendMode) =>
    set((s) => {
      const p = s.project;
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex
          ? {
              ...f,
              layers: f.layers.map((l) =>
                l.id === id ? { ...l, blendMode } : l,
              ),
            }
          : f,
      );
      return { project: { ...p, frames } };
    }),

  mergeLayerDown: () => {
    const s = get();
    const p = s.project;
    const fr = currentFrame(p);
    const idx = fr.layers.findIndex((l) => l.id === p.activeLayerId);
    if (idx <= 0) return;

    get().pushHistory();
    set((st) => {
      const proj = st.project;
      const frame = currentFrame(proj);
      const layerIdx = frame.layers.findIndex((l) => l.id === proj.activeLayerId);
      if (layerIdx <= 0) return st;

      const below = frame.layers[layerIdx - 1];
      const above = frame.layers[layerIdx];
      const merged = new Uint8ClampedArray(below.pixels);
      compositeLayerOnto(
        merged,
        above.pixels,
        proj.width,
        proj.height,
        above.blendMode ?? "normal",
        above.opacity,
      );

      const layers = frame.layers
        .filter((_, i) => i !== layerIdx)
        .map((l, i) =>
          i === layerIdx - 1 ? { ...below, pixels: merged } : l,
        );

      const frames = proj.frames.map((f, i) =>
        i === proj.currentFrameIndex ? { ...f, layers } : f,
      );

      return {
        project: {
          ...proj,
          frames,
          activeLayerId: below.id,
        },
      };
    });
  },

  flattenLayers: () => {
    const s = get();
    const p = s.project;
    const fr = currentFrame(p);
    if (fr.layers.length <= 1) return;

    get().pushHistory();
    set((st) => {
      const proj = st.project;
      const frame = currentFrame(proj);
      if (frame.layers.length <= 1) return st;

      const comp = compositeFrame(frame, proj.width, proj.height);
      const merged = createLayer(proj.width, proj.height, {
        preset: "flattened",
      });
      merged.pixels = comp;
      merged.opacity = 1;
      merged.blendMode = "normal";

      const frames = proj.frames.map((f, i) =>
        i === proj.currentFrameIndex ? { ...f, layers: [merged] } : f,
      );

      return {
        project: {
          ...proj,
          frames,
          activeLayerId: merged.id,
        },
      };
    });
  },

  moveLayer: (id, dir) => {
    get().pushHistory();
    set((s) => {
      const p = s.project;
      const fr = currentFrame(p);
      const idx = fr.layers.findIndex((l) => l.id === id);
      const ni = idx + dir;
      if (idx < 0 || ni < 0 || ni >= fr.layers.length) return s;
      const layers = [...fr.layers];
      [layers[idx], layers[ni]] = [layers[ni], layers[idx]];
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex ? { ...f, layers } : f,
      );
      return { project: { ...p, frames } };
    });
  },

  reorderLayer: (layerId, targetDisplayIndex) => {
    const s = get();
    const fr = currentFrame(s.project);
    const display = [...fr.layers].reverse();
    const fromDisplay = display.findIndex((l) => l.id === layerId);
    if (fromDisplay < 0) return;
    const toDisplay = Math.max(0, Math.min(display.length - 1, targetDisplayIndex));
    if (fromDisplay === toDisplay) return;

    get().pushHistory();
    set((st) => {
      const p = st.project;
      const frame = currentFrame(p);
      const list = [...frame.layers].reverse();
      const [moved] = list.splice(fromDisplay, 1);
      list.splice(toDisplay, 0, moved);
      const layers = list.reverse();
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex ? { ...f, layers } : f,
      );
      return { project: { ...p, frames } };
    });
  },

  renameLayer: (id, name) =>
    set((s) => {
      const p = s.project;
      const frames = p.frames.map((f, i) =>
        i === p.currentFrameIndex
          ? {
              ...f,
              layers: f.layers.map((l) =>
                l.id === id ? { ...l, name, nameCustomized: true } : l,
              ),
            }
          : f,
      );
      return { project: { ...p, frames } };
    }),

  pushHistory: () => {
    const s = get();
    const snap = snapshot(s);
    let history = s.history.slice(0, s.historyIndex + 1);
    history.push(snap);
    if (history.length > MAX_HISTORY) history = history.slice(-MAX_HISTORY);
    set({ history, historyIndex: history.length - 1 });
  },

  undo: () => {
    const s = get();
    if (s.historyIndex <= 0) return;
    const historyIndex = s.historyIndex - 1;
    set({
      project: applySnapshot(s.project, s.history[historyIndex]),
      historyIndex,
      selection: null,
      canvasRevision: s.canvasRevision + 1,
      zoomRevision: s.zoomRevision + 1,
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    queueMicrotask(() => settleCanvasViewportLayout(true));
  },

  redo: () => {
    const s = get();
    if (s.historyIndex >= s.history.length - 1) return;
    const historyIndex = s.historyIndex + 1;
    set({
      project: applySnapshot(s.project, s.history[historyIndex]),
      historyIndex,
      selection: null,
      canvasRevision: s.canvasRevision + 1,
      zoomRevision: s.zoomRevision + 1,
    });
    syncMainCanvasSizeFromStore();
    flushCanvasRedraw();
    queueMicrotask(() => settleCanvasViewportLayout(true));
  },

  setBrushSize: (brushSize) => set({ brushSize }),

  setSymmetryMode: (symmetryMode) => set({ symmetryMode }),

  paintPixel: (x, y, color, pressure = 0.5) => {
    const s = get();
    const p = s.project;
    const prefs = useDrawingPrefsStore.getState();
    const strength = pressureStrength(pressure, prefs.penPressureEnabled);
    let draw = snapColorForDraw(p, color);
    let brushSize: BrushSize = s.brushSize;
    if (prefs.penPressureEnabled) {
      if (prefs.penPressureMode === "opacity") {
        draw = applyPressureToColor(draw, strength);
      } else {
        brushSize = strength < 0.34 ? 1 : strength < 0.67 ? 2 : 3;
      }
    }
    const targets = paintTargets(
      x,
      y,
      p.width,
      p.height,
      brushSize,
      s.symmetryMode,
    );
    if (targets.length === 0) return;
    set((state) => {
      const proj = state.project;
      const info = activeLayerPixels(proj);
      if (!info) return state;
      return {
        project: updateActiveLayerPixels(proj, (pixels, w) => {
          for (const pt of targets) {
            const cur = getPixel(pixels, pt.x, pt.y, w);
            if (!colorsEqual(cur, draw)) {
              setPixel(pixels, pt.x, pt.y, w, draw);
            }
          }
        }),
      };
    });
  },

  erasePixel: (x, y, pressure) => {
    get().paintPixel(x, y, TRANSPARENT, pressure);
  },

  fillAt: (x, y, color) => {
    get().pushHistory();
    const draw = snapColorForDraw(get().project, color);
    set((s) => {
      const p = s.project;
      if (!activeLayerPixels(p)) return s;
      return {
        project: updateActiveLayerPixels(p, (pixels, w, h) => {
          floodFill(pixels, w, h, x, y, draw);
        }),
      };
    });
  },

  pickColor: (x, y) => {
    const p = get().project;
    if (x < 0 || y < 0 || x >= p.width || y >= p.height) return null;
    const comp = compositeFrame(currentFrame(p), p.width, p.height);
    const picked = getPixel(comp, x, y, p.width);
    return snapColorForDraw(p, picked);
  },

  setShapeKind: (shapeKind) =>
    set({ shapeKind, bezierDraft: [], shapeStart: null }),

  startLine: (x, y) => set({ lineStart: { x, y } }),

  startShape: (x, y) => set({ shapeStart: { x, y } }),

  commitShape: (x, y, color) => {
    const s = get();
    if (!s.shapeStart) return;
    get().pushHistory();
    const draw = snapColorForDraw(s.project, color);
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;
    set({
      project: updateActiveLayerPixels(p, (pixels, w, h) => {
        drawShape(
          pixels,
          w,
          h,
          s.shapeKind,
          s.shapeStart!.x,
          s.shapeStart!.y,
          x,
          y,
          draw,
        );
      }),
      shapeStart: null,
    });
  },

  commitLine: (x, y, color) => {
    const s = get();
    if (!s.lineStart) return;
    const draw = snapColorForDraw(s.project, color);
    get().pushHistory();
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;
    set({
      project: updateActiveLayerPixels(p, (pixels, w, h) => {
        drawLine(
          pixels,
          w,
          h,
          s.lineStart!.x,
          s.lineStart!.y,
          x,
          y,
          draw,
        );
      }),
      lineStart: null,
    });
  },

  clearSelection: () => {
    const sel = get().selection;
    if (sel?.pixels && sel.restoreOnCancel) {
      get().pushHistory();
      const p = get().project;
      const info = activeLayerPixels(p);
      if (info) {
        stampBufferOnLayer(
          info.pixels,
          p.width,
          p.height,
          sel.pixels,
          sel.w,
          sel.h,
          sel.x + sel.offsetX,
          sel.y + sel.offsetY,
        );
        set({ project: { ...p } });
      }
    }
    set({ selection: null });
  },

  selectAll: () => {
    const p = get().project;
    if (p.width <= 0 || p.height <= 0) return;
    get().setSelectionRect(0, 0, p.width, p.height);
  },

  setSelectionRect: (x, y, w, h) => {
    const s = get();
    const p = s.project;
    const nx = Math.max(0, Math.min(x, p.width - 1));
    const ny = Math.max(0, Math.min(y, p.height - 1));
    const nw = Math.max(1, Math.min(w, p.width - nx));
    const nh = Math.max(1, Math.min(h, p.height - ny));
    const info = activeLayerPixels(p);
    if (!info) return;
    const src = info.pixels;
    const pixels = new Uint8ClampedArray(nw * nh * 4);
    for (let py = 0; py < nh; py++) {
      for (let px = 0; px < nw; px++) {
        const si = ((ny + py) * p.width + (nx + px)) * 4;
        const di = (py * nw + px) * 4;
        pixels[di] = src[si];
        pixels[di + 1] = src[si + 1];
        pixels[di + 2] = src[si + 2];
        pixels[di + 3] = src[si + 3];
      }
    }
    set({
      selection: {
        x: nx,
        y: ny,
        w: nw,
        h: nh,
        pixels,
        offsetX: 0,
        offsetY: 0,
      },
    });
  },

  cutSelection: async () => {
    if (!get().selection?.pixels) get().selectAll();
    if (!get().selection?.pixels) return;
    await get().copySelectionToClipboard();
    get().deleteSelection({ clearFloatingPixels: false });
  },

  deleteSelection: (options?: { clearFloatingPixels?: boolean }) => {
    const clearFloatingPixels = options?.clearFloatingPixels ?? true;
    const s = get();
    if (!s.selection?.pixels) return;
    get().pushHistory();
    const sel = s.selection;
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;
    for (let y = 0; y < sel.h; y++) {
      for (let x = 0; x < sel.w; x++) {
        const tx = sel.x + sel.offsetX + x;
        const ty = sel.y + sel.offsetY + y;
        if (tx >= 0 && tx < p.width && ty >= 0 && ty < p.height) {
          setPixel(info.pixels, tx, ty, p.width, TRANSPARENT);
        }
      }
    }
    const pixels = clearFloatingPixels
      ? new Uint8ClampedArray(sel.pixels.length)
      : sel.pixels;
    set({
      project: { ...p },
      selection: {
        ...sel,
        pixels,
        floating: clearFloatingPixels ? sel.floating : true,
        restoreOnCancel: clearFloatingPixels
          ? sel.restoreOnCancel
          : true,
      },
    });
  },

  copySelectionToClipboard: async () => {
    if (!get().selection?.pixels) get().selectAll();
    const sel = get().selection;
    if (!sel?.pixels) return;
    writeInternalClip({
      w: sel.w,
      h: sel.h,
      data: Array.from(sel.pixels),
    });
    await writeSelectionToSystemClipboard(sel.pixels, sel.w, sel.h);
  },

  pasteFromClipboard: async () => {
    const sys = await readImageFromSystemClipboard();
    if (sys) {
      get().pasteFromBuffer(sys.buffer, sys.width, sys.height);
      return;
    }
    const internal = readInternalClip();
    if (internal) {
      get().pasteFromBuffer(
        new Uint8ClampedArray(internal.data),
        internal.w,
        internal.h,
      );
    }
  },

  pasteFromBuffer: (buffer, w, h) => {
    get().pushHistory();
    const p = get().project;
    const { x, y } = pasteSelectionAnchor(
      p.width,
      p.height,
      w,
      h,
      get().cursorPosition,
    );
    set({
      selection: {
        x,
        y,
        w,
        h,
        pixels: clonePixels(buffer),
        offsetX: 0,
        offsetY: 0,
        floating: true,
      },
    });
  },

  commitSelection: () => {
    const sel = get().selection;
    if (!sel?.pixels) return;
    get().stampPixels(
      sel.pixels,
      sel.w,
      sel.h,
      sel.x + sel.offsetX,
      sel.y + sel.offsetY,
    );
    set({ selection: null });
  },

  moveSelection: (dx, dy) => {
    const sel = get().selection;
    if (!sel) return;
    set({
      selection: {
        ...sel,
        offsetX: sel.offsetX + dx,
        offsetY: sel.offsetY + dy,
      },
    });
  },

  flipSelectionHorizontal: () => {
    const s = get();
    const sel = s.selection;
    if (!sel?.pixels) return;
    get().pushHistory();
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;

    const rx = sel.x + sel.offsetX;
    const ry = sel.y + sel.offsetY;
    flipLayerRegionHorizontal(
      info.pixels,
      p.width,
      p.height,
      rx,
      ry,
      sel.w,
      sel.h,
    );
    const pixels = flipBufferHorizontal(sel.pixels, sel.w, sel.h);

    set({
      project: { ...p },
      selection: { ...sel, pixels },
    });
  },

  flipSelectionVertical: () => {
    const s = get();
    const sel = s.selection;
    if (!sel?.pixels) return;
    get().pushHistory();
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;

    const rx = sel.x + sel.offsetX;
    const ry = sel.y + sel.offsetY;
    flipLayerRegionVertical(
      info.pixels,
      p.width,
      p.height,
      rx,
      ry,
      sel.w,
      sel.h,
    );
    const pixels = flipBufferVertical(sel.pixels, sel.w, sel.h);

    set({
      project: { ...p },
      selection: { ...sel, pixels },
    });
  },

  rotateSelection90CW: () => {
    const sel = get().selection;
    if (!sel?.pixels) return;
    get().pushHistory();
    const p = get().project;
    const info = activeLayerPixels(p);
    if (!info) return;
    const rx = sel.x + sel.offsetX;
    const ry = sel.y + sel.offsetY;
    clearLayerRect(info.pixels, p.width, p.height, rx, ry, sel.w, sel.h);
    const t = rotateBuffer90CW(sel.pixels, sel.w, sel.h);
    stampBufferOnLayer(info.pixels, p.width, p.height, t.data, t.w, t.h, rx, ry);
    set({
      project: { ...p },
      selection: {
        ...sel,
        w: t.w,
        h: t.h,
        pixels: t.data,
        offsetX: 0,
        offsetY: 0,
        floating: true,
      },
    });
  },

  rotateSelection90CCW: () => {
    const sel = get().selection;
    if (!sel?.pixels) return;
    get().pushHistory();
    const p = get().project;
    const info = activeLayerPixels(p);
    if (!info) return;
    const rx = sel.x + sel.offsetX;
    const ry = sel.y + sel.offsetY;
    clearLayerRect(info.pixels, p.width, p.height, rx, ry, sel.w, sel.h);
    const t = rotateBuffer90CCW(sel.pixels, sel.w, sel.h);
    stampBufferOnLayer(info.pixels, p.width, p.height, t.data, t.w, t.h, rx, ry);
    set({
      project: { ...p },
      selection: {
        ...sel,
        w: t.w,
        h: t.h,
        pixels: t.data,
        offsetX: 0,
        offsetY: 0,
        floating: true,
      },
    });
  },

  scaleSelectionUp: () => {
    const sel = get().selection;
    if (!sel?.pixels) return;
    get().pushHistory();
    const p = get().project;
    const info = activeLayerPixels(p);
    if (!info) return;
    const rx = sel.x + sel.offsetX;
    const ry = sel.y + sel.offsetY;
    clearLayerRect(info.pixels, p.width, p.height, rx, ry, sel.w, sel.h);
    const t = scaleBufferNearest(sel.pixels, sel.w, sel.h, 2);
    stampBufferOnLayer(info.pixels, p.width, p.height, t.data, t.w, t.h, rx, ry);
    set({
      project: { ...p },
      selection: {
        ...sel,
        w: t.w,
        h: t.h,
        pixels: t.data,
        offsetX: 0,
        offsetY: 0,
        floating: true,
      },
    });
  },

  scaleSelectionDown: () => {
    const sel = get().selection;
    if (!sel?.pixels) return;
    get().pushHistory();
    const p = get().project;
    const info = activeLayerPixels(p);
    if (!info) return;
    const rx = sel.x + sel.offsetX;
    const ry = sel.y + sel.offsetY;
    clearLayerRect(info.pixels, p.width, p.height, rx, ry, sel.w, sel.h);
    const t = scaleBufferNearest(sel.pixels, sel.w, sel.h, 0.5);
    stampBufferOnLayer(info.pixels, p.width, p.height, t.data, t.w, t.h, rx, ry);
    set({
      project: { ...p },
      selection: {
        ...sel,
        w: t.w,
        h: t.h,
        pixels: t.data,
        offsetX: 0,
        offsetY: 0,
        floating: true,
      },
    });
  },

  stampPixels: (src, sw, sh, dx, dy) => {
    get().pushHistory();
    const s = get();
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const si = (y * sw + x) * 4;
        if (src[si + 3] === 0) continue;
        const tx = dx + x;
        const ty = dy + y;
        if (tx < 0 || ty < 0 || tx >= p.width || ty >= p.height) continue;
        const raw: Rgba = {
          r: src[si],
          g: src[si + 1],
          b: src[si + 2],
          a: src[si + 3],
        };
        setPixel(info.pixels, tx, ty, p.width, snapColorForDraw(p, raw));
      }
    }
    set({ project: { ...p } });
  },

  beginAiCorrectionPreview: (previewPixels, targetLayerId) => {
    get().cancelAiCorrectionPreview();
    const p = get().project;
    const idx = p.currentFrameIndex;
    const frame = currentFrame(p);
    const preview = createLayer(p.width, p.height, {
      autoNameIndex: frame.layers.length + 1,
    });
    preview.name = t("aiCorrection.previewLayerName");
    preview.nameCustomized = true;
    preview.pixels = previewPixels;
    preview.opacity = 0.88;
    const frames = p.frames.map((f, fi) =>
      fi === idx ? { ...f, layers: [...f.layers, preview] } : f,
    );
    set({
      project: { ...p, frames, activeLayerId: preview.id },
      aiCorrectionPreview: {
        previewLayerId: preview.id,
        targetLayerId,
        frameIndex: idx,
      },
      selection: null,
    });
  },

  applyAiCorrection: (id) => {
    if (!useAiCorrectionStore.getState().enabled) return;
    const s = get();
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;

    if (id === "alignCheck") {
      const frame = currentFrame(p);
      const layerIdx = frame.layers.findIndex((l) => l.id === p.activeLayerId);
      const prev = p.frames[p.currentFrameIndex - 1];
      if (layerIdx < 0 || !prev?.layers[layerIdx]) return;
      const curLayer = frame.layers[layerIdx];
      const prevLayer = prev.layers[layerIdx];
      const curB = layerBounds(curLayer.pixels, p.width, p.height);
      const prevB = layerBounds(prevLayer.pixels, p.width, p.height);
      if (!curB || !prevB) return;

      const curCx = (curB.minX + curB.maxX) / 2;
      const curCy = (curB.minY + curB.maxY) / 2;
      const prevCx = (prevB.minX + prevB.maxX) / 2;
      const prevCy = (prevB.minY + prevB.maxY) / 2;
      const dx = Math.round(prevCx - curCx);
      const dy = Math.round(prevCy - curCy);
      if (dx === 0 && dy === 0) return;

      const previewPixels = shiftPixels(
        curLayer.pixels,
        p.width,
        p.height,
        dx,
        dy,
      );
      get().beginAiCorrectionPreview(previewPixels, info.layerId);
      return;
    }

    if (id === "lightInterpolate") {
      const frame = currentFrame(p);
      const layerIdx = frame.layers.findIndex((l) => l.id === p.activeLayerId);
      const prev = p.frames[p.currentFrameIndex - 1];
      const next = p.frames[p.currentFrameIndex + 1];
      if (layerIdx < 0 || !prev?.layers[layerIdx] || !next?.layers[layerIdx]) return;

      const previewPixels = interpolatePixels(
        prev.layers[layerIdx].pixels,
        next.layers[layerIdx].pixels,
        p.width,
        p.height,
      );
      get().beginAiCorrectionPreview(previewPixels, info.layerId);
      return;
    }

    const next = runAiCorrection(id, info.pixels, p.width, p.height);
    get().beginAiCorrectionPreview(next, info.layerId);
  },

  cancelAiCorrectionPreview: () => {
    const prev = get().aiCorrectionPreview;
    if (!prev) return;
    const p = get().project;
    const frames = p.frames.map((f, fi) => {
      if (fi !== prev.frameIndex) return f;
      return {
        ...f,
        layers: f.layers.filter((l) => l.id !== prev.previewLayerId),
      };
    });
    set({
      project: { ...p, frames, activeLayerId: prev.targetLayerId },
      aiCorrectionPreview: null,
    });
  },

  commitAiCorrectionPreview: () => {
    const prev = get().aiCorrectionPreview;
    if (!prev) return;
    const p = get().project;
    const frame = p.frames[prev.frameIndex];
    const preview = frame?.layers.find((l) => l.id === prev.previewLayerId);
    if (!preview) {
      get().cancelAiCorrectionPreview();
      return;
    }
    get().pushHistory();
    const frames = p.frames.map((f, fi) => {
      if (fi !== prev.frameIndex) return f;
      const layers = f.layers
        .filter((l) => l.id !== prev.previewLayerId)
        .map((l) =>
          l.id === prev.targetLayerId
            ? { ...l, pixels: clonePixels(preview.pixels) }
            : l,
        );
      return { ...f, layers };
    });
    set({
      project: { ...p, frames, activeLayerId: prev.targetLayerId },
      aiCorrectionPreview: null,
      selection: null,
    });
  },

  exportPng: async () => {
    if (!gateExport()) return;
    const s = get();
    const p = s.project;
    const suggested =
      s.pngSaveFileName ?? `frame_${p.currentFrameIndex + 1}.png`;
    try {
      const blob = await renderFrameToPngBlob(
        currentFrame(p),
        p.width,
        p.height,
        p,
      );
      const result = await savePngBlob(blob, suggested, s.pngSaveHandle);
      set({
        pngSaveHandle: result.handle,
        pngSaveFileName: result.fileName,
      });
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError(err);
    }
  },

  exportPngSaveAs: async () => {
    if (!gateExport()) return;
    const s = get();
    const p = s.project;
    const suggested =
      s.pngSaveFileName ?? `frame_${p.currentFrameIndex + 1}.png`;
    try {
      const blob = await renderFrameToPngBlob(
        currentFrame(p),
        p.width,
        p.height,
        p,
      );
      const result = await savePngBlob(blob, suggested, s.pngSaveHandle, {
        forcePicker: true,
      });
      set({
        pngSaveHandle: result.handle,
        pngSaveFileName: result.fileName,
      });
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError((err));
    }
  },

  exportGif: async (options) => {
    if (!gateExport()) return;
    const s = get();
    const p = s.project;
    if (p.frames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    const indices = options?.frameIndices;
    const frameStart = options?.frameStart ?? 0;
    const frameEnd = options?.frameEnd ?? p.frames.length - 1;
    if (!indices?.length && frameStart > frameEnd) {
      notifyError(new Error("errors.gifInvalidRange"));
      return;
    }
    const fps = options?.fps ?? s.playFps;
    try {
      const blob = renderProjectToGifBlob(p.frames, p.width, p.height, {
        fps,
        repeat: options?.repeat ?? 0,
        frameStart,
        frameEnd,
        frameIndices: indices,
        colorMode: p.colorMode,
        palette: p.palette,
      });
      await saveBlobAs(blob, options?.fileName ?? "animation.gif", [
        {
          description: "GIF animation",
          accept: { "image/gif": [".gif"] },
        },
      ]);
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError(err);
    }
  },

  exportSpriteSheetBundle: async (options) => {
    if (!gateExport()) return;
    const s = get();
    const p = s.project;
    if (p.frames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    const indices = options.frameIndices;
    const exportFrames =
      indices?.length ?
        indices
          .filter((i) => i >= 0 && i < p.frames.length)
          .map((i) => p.frames[i])
      : p.frames;
    if (exportFrames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    try {
      const locale = resolveLocale(useLocaleStore.getState().preference);
      const { frameIndices: _fi, bundleFileName, ...sheetOpts } = options;
      const sheetOptions: SpriteSheetExportOptions = {
        ...sheetOpts,
        fps: options.fps ?? s.playFps,
        tagFps: p.animationTagFps,
      };
      const blob = await buildSpriteSheetZipBlob(
        exportFrames,
        p.width,
        p.height,
        {
          ...sheetOptions,
          readmeLocale: locale,
          includeReadme: true,
          alwaysGodotImport: true,
        },
      );
      await saveBlobAs(
        blob,
        bundleFileName ?? "spritesheet_bundle.zip",
        [
        {
          description: "Sprite sheet bundle ZIP",
          accept: { "application/zip": [".zip"] },
        },
      ],
      );
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError(err);
    }
  },

  exportAllTagsBundle: async (options) => {
    if (!gateExport() || !gateAllTagsZip()) return;
    const s = get();
    const p = s.project;
    if (p.frames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    try {
      const prefs = loadExportPrefs();
      const locale = resolveLocale(useLocaleStore.getState().preference);
      const blob = await buildAllTagsExportZip(p, s.playFps, prefs, {
        includeGif: options?.includeGif ?? true,
        includeSpriteBundle: options?.includeSpriteBundle ?? true,
        readmeLocale: locale,
      });
      await saveBlobAs(blob, "export_all_tags.zip", [
        {
          description: "All animation tags export",
          accept: { "application/zip": [".zip"] },
        },
      ]);
      notifySuccess(t("export.allTagsDone"));
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError(err);
    }
  },

  toggleTileEdgeHighlight: () =>
    set((st) => ({ tileEdgeHighlight: !st.tileEdgeHighlight })),

  checkTileSeam: () => {
    const s = get();
    const p = s.project;
    const frame = p.frames[p.currentFrameIndex];
    if (!frame) return;
    const count = seamIssuesForFrame(frame, p.width, p.height);
    if (count === 0) {
      notifySuccess(t("tile.seamOk"));
    } else {
      notifyInfo(t("tile.seamIssues", { count }));
    }
  },

  applyTileSeamFix: () => {
    const s = get();
    const p = s.project;
    const info = activeLayerPixels(p);
    if (!info) return;
    const next = runAiCorrection("tileSeam", info.pixels, p.width, p.height);
    s.pushHistory();
    const fi = p.currentFrameIndex;
    const frames = p.frames.map((f, i) => {
      if (i !== fi) return f;
      return {
        ...f,
        layers: f.layers.map((l) =>
          l.id === p.activeLayerId
            ? { ...l, pixels: clonePixels(next) }
            : l,
        ),
      };
    });
    set({
      project: { ...p, frames },
      canvasRevision: s.canvasRevision + 1,
    });
    notifySuccess(t("tile.fixDone"));
  },

  exportAllFramesZip: async (options?: {
    frameIndices?: number[];
    fileName?: string;
  }) => {
    if (!gateExport()) return;
    const s = get();
    const p = s.project;
    if (p.frames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    const indices = options?.frameIndices;
    const exportFrames =
      indices?.length ?
        indices
          .filter((i) => i >= 0 && i < p.frames.length)
          .map((i) => p.frames[i])
      : p.frames;
    if (exportFrames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    try {
      const blob = await buildAllFramesZipBlob(
        exportFrames,
        p.width,
        p.height,
        p,
      );
      await saveBlobAs(
        blob,
        options?.fileName ?? `frames_${p.width}x${p.height}.zip`,
        [
        {
          description: "ZIP archive",
          accept: { "application/zip": [".zip"] },
        },
      ]);
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError((err));
    }
  },

  exportSpriteSheet: async (options) => {
    if (!gateExport()) return;
    const s = get();
    const p = s.project;
    if (p.frames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    const indices = options.frameIndices;
    const exportFrames =
      indices?.length ?
        indices
          .filter((i) => i >= 0 && i < p.frames.length)
          .map((i) => p.frames[i])
      : p.frames;
    if (exportFrames.length === 0) {
      notifyError(new Error("errors.gifNoFrames"));
      return;
    }
    try {
      const { frameIndices: _fi, bundleFileName: _bn, ...sheetOpts } = options;
      const sheetOptions: SpriteSheetExportOptions = {
        ...sheetOpts,
        fps: options.fps ?? s.playFps,
        tagFps: p.animationTagFps,
      };
      const { pixels, meta } = renderSpriteSheetPixels(
        exportFrames,
        p.width,
        p.height,
        sheetOptions,
      );
      const png = await rgbaToPngBlob(pixels, meta.sheetWidth, meta.sheetHeight);
      const baseName = "spritesheet";
      const textureFileName = `${baseName}.png`;
      await saveBlobAs(png, textureFileName, [
        {
          description: "PNG sprite sheet",
          accept: { "image/png": [".png"] },
        },
      ]);
      if (options.includeMetadata) {
        downloadTextFile(
          JSON.stringify(meta, null, 2),
          `${baseName}.json`,
        );
      }
      const game = options.gameExport;
      const gameOpts = {
        textureFileName,
        fps: sheetOptions.fps ?? s.playFps,
        pixelsPerUnit: game?.pixelsPerUnit,
      };
      if (game?.godot) {
        downloadTextFile(
          JSON.stringify(
            buildGodotSpriteJson(meta, p.frames, gameOpts),
            null,
            2,
          ),
          `${baseName}_godot.json`,
        );
      }
      if (game?.unity) {
        downloadTextFile(
          JSON.stringify(
            buildUnitySpriteJson(meta, p.frames, gameOpts),
            null,
            2,
          ),
          `${baseName}_unity.json`,
        );
      }
      if (game?.aseprite) {
        downloadTextFile(
          JSON.stringify(
            buildAsepriteSheetJson(meta, p.frames, gameOpts),
            null,
            2,
          ),
          `${baseName}_aseprite.json`,
        );
      }
    } catch (err) {
      if (err instanceof SaveCancelledError) return;
      notifyError((err));
    }
  },

  setPlaying: (isPlaying) => set({ isPlaying }),
  setPlayFps: (playFps) => set({ playFps }),
  togglePlayScopedToTag: () =>
    set((s) => ({ playScopedToTag: !s.playScopedToTag })),
  })),
);

// init history
const initial = useEditorStore.getState();
const snap = {
  width: initial.project.width,
  height: initial.project.height,
  frames: initial.project.frames.map((f) => cloneFrame(f)),
  currentFrameIndex: 0,
  activeLayerId: initial.project.activeLayerId,
};
useEditorStore.setState({
  history: [snap],
  historyIndex: 0,
  savedHistoryIndex: 0,
});
