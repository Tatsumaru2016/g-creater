export type ToolId =
  | "pen"
  | "eraser"
  | "fill"
  | "color"
  | "shape"
  | "rect"
  | "move";

export type ShapeKind = "line" | "circle" | "rect" | "ellipse" | "bezier";

export type ColorMode = "rgba" | "indexed";

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type LayerBlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "add"
  | "difference";

export type LayerAutoNamePreset = "indexed" | "flattened";

export interface Layer {
  id: string;
  name: string;
  /** true = `name` is user-defined and fixed across locale changes */
  nameCustomized?: boolean;
  /** Used when nameCustomized is false and preset is "indexed" */
  autoNameIndex?: number;
  autoNamePreset?: LayerAutoNamePreset;
  visible: boolean;
  opacity: number;
  blendMode: LayerBlendMode;
  pixels: Uint8ClampedArray;
  /** false = exclude from onion-skin preview (default: include) */
  onionSkin?: boolean;
  /** true = visible reference / trace layer (no paint on this layer) */
  reference?: boolean;
  /** Optional part name for syncing the same layer across frames */
  partTag?: string;
}

export interface Frame {
  id: string;
  name: string;
  layers: Layer[];
  /** Sprite pivot X in canvas pixels (default: canvas center) */
  pivotX?: number;
  /** Sprite pivot Y in canvas pixels (default: canvas center) */
  pivotY?: number;
  /** Animation clip tag for game export (default: "default") */
  tag?: string;
}

export interface Selection {
  x: number;
  y: number;
  w: number;
  h: number;
  /** copied pixels from active layer at selection time */
  pixels: Uint8ClampedArray | null;
  offsetX: number;
  offsetY: number;
  /** true after cut/paste — layer may not match floating preview until commit */
  floating?: boolean;
  /** Esc restores pixels to the layer (cut) */
  restoreOnCancel?: boolean;
}

export interface Project {
  width: number;
  height: number;
  colorMode: ColorMode;
  palette: Rgba[];
  activeColorIndex: number;
  primaryColor: Rgba;
  secondaryColor: Rgba;
  frames: Frame[];
  currentFrameIndex: number;
  activeLayerId: string;
  /** Per animation-tag FPS overrides (falls back to timeline playFps) */
  animationTagFps?: Record<string, number>;
}

export interface EditorSnapshot {
  width: number;
  height: number;
  frames: Frame[];
  currentFrameIndex: number;
  activeLayerId: string;
}
