import type { ToolId } from "../types";

export type ToolShortcutId =
  | "pen"
  | "eraser"
  | "fill"
  | "color"
  | "shape"
  | "rect"
  | "move";

export type ActionShortcutId =
  | "zoomIn"
  | "zoomOut"
  | "swapColors"
  | "transparent"
  | "toggleOnion";

export const ACTION_SHORTCUT_IDS: ActionShortcutId[] = [
  "zoomIn",
  "zoomOut",
  "swapColors",
  "transparent",
  "toggleOnion",
];

export const TOOL_SHORTCUT_IDS: ToolShortcutId[] = [
  "pen",
  "eraser",
  "fill",
  "color",
  "shape",
  "rect",
  "move",
];

export const DEFAULT_ACTION_KEYS: Record<ActionShortcutId, string> = {
  zoomIn: "]",
  zoomOut: "[",
  swapColors: "x",
  transparent: "t",
  toggleOnion: "o",
};

export const DEFAULT_TOOL_KEYS: Record<ToolShortcutId, string> = {
  pen: "b",
  eraser: "e",
  fill: "g",
  color: "i",
  shape: "l",
  rect: "r",
  move: "v",
};

const TOOL_ID_MAP: Record<ToolShortcutId, ToolId> = {
  pen: "pen",
  eraser: "eraser",
  fill: "fill",
  color: "color",
  shape: "shape",
  rect: "rect",
  move: "move",
};

export function normalizeShortcutKey(raw: string): string | null {
  const k = raw.trim().toLowerCase();
  if (k.length !== 1) return null;
  if (!/^[a-z0-9]$/.test(k)) return null;
  return k;
}

export function mergeToolKeys(
  overrides: Partial<Record<ToolShortcutId, string>> | undefined,
): Record<ToolShortcutId, string> {
  const out = { ...DEFAULT_TOOL_KEYS };
  if (!overrides) return out;
  for (const id of TOOL_SHORTCUT_IDS) {
    const norm = normalizeShortcutKey(overrides[id] ?? "");
    if (norm) out[id] = norm;
  }
  return out;
}

export function mergeActionKeys(
  overrides: Partial<Record<ActionShortcutId, string>> | undefined,
): Record<ActionShortcutId, string> {
  const out = { ...DEFAULT_ACTION_KEYS };
  if (!overrides) return out;
  for (const id of ACTION_SHORTCUT_IDS) {
    const norm = normalizeShortcutKey(overrides[id] ?? "");
    if (norm) out[id] = norm;
  }
  return out;
}

export function buildKeyToToolMap(
  keys: Record<ToolShortcutId, string>,
): Record<string, ToolId> {
  const map: Record<string, ToolId> = {};
  for (const id of TOOL_SHORTCUT_IDS) {
    const key = keys[id];
    const tool = TOOL_ID_MAP[id];
    if (!key || map[key]) continue;
    map[key] = tool;
  }
  return map;
}

export function findDuplicateToolKeys(
  keys: Record<ToolShortcutId, string>,
): string[] {
  const seen = new Map<string, ToolShortcutId>();
  const dupes: string[] = [];
  for (const id of TOOL_SHORTCUT_IDS) {
    const key = keys[id];
    const prev = seen.get(key);
    if (prev) {
      if (!dupes.includes(key)) dupes.push(key);
    } else {
      seen.set(key, id);
    }
  }
  return dupes;
}
