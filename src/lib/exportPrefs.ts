import type { SpriteSheetLayout } from "./spriteSheet";

export interface TagExportPreset {
  gifLoop?: number;
  gifUseCurrentTag?: boolean;
  spriteUseCurrentTag?: boolean;
  zipUseCurrentTag?: boolean;
  layout?: SpriteSheetLayout;
  padding?: number;
  gridColumns?: number;
  includeMetadata?: boolean;
  exportGodot?: boolean;
  exportUnity?: boolean;
  exportAseprite?: boolean;
  unityPpu?: number;
}

export interface ExportPrefs {
  layout: SpriteSheetLayout;
  padding: number;
  gridColumns: number;
  includeMetadata: boolean;
  exportGodot: boolean;
  exportUnity: boolean;
  exportAseprite: boolean;
  unityPpu: number;
  gifLoop: number;
  gifUseCurrentTag: boolean;
  spriteUseCurrentTag: boolean;
  zipUseCurrentTag: boolean;
  /** Last tag selected in export modal preset editor */
  presetEditTag?: string;
  tagPresets: Record<string, TagExportPreset>;
}

const STORAGE_KEY = "dotcreater-export-prefs-v2";
const LEGACY_KEY = "dotcreater-export-prefs-v1";

const DEFAULTS: ExportPrefs = {
  layout: "grid",
  padding: 0,
  gridColumns: 0,
  includeMetadata: true,
  exportGodot: false,
  exportUnity: false,
  exportAseprite: false,
  unityPpu: 100,
  gifLoop: 0,
  gifUseCurrentTag: true,
  spriteUseCurrentTag: false,
  zipUseCurrentTag: false,
  tagPresets: {},
};

function parseStored(raw: string): ExportPrefs {
  const parsed = JSON.parse(raw) as Partial<ExportPrefs> & {
    tagPresets?: Record<string, TagExportPreset>;
  };
  return {
    ...DEFAULTS,
    ...parsed,
    tagPresets: { ...DEFAULTS.tagPresets, ...parsed.tagPresets },
  };
}

export function loadExportPrefs(): ExportPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseStored(raw);
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) return parseStored(legacy);
    return { ...DEFAULTS, tagPresets: {} };
  } catch {
    return { ...DEFAULTS, tagPresets: {} };
  }
}

export function saveExportPrefs(prefs: ExportPrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore quota */
  }
}

/** Merge global prefs with a tag-specific preset (if any). */
export function prefsForTag(
  prefs: ExportPrefs,
  tag: string,
): ExportPrefs & TagExportPreset {
  const preset = prefs.tagPresets[tag];
  if (!preset) return { ...prefs };
  return { ...prefs, ...preset, tagPresets: prefs.tagPresets };
}

export function buildTagPresetSnapshot(state: {
  gifLoop: number;
  gifUseCurrentTag: boolean;
  spriteUseCurrentTag: boolean;
  zipUseCurrentTag: boolean;
  layout: SpriteSheetLayout;
  padding: number;
  gridColumns: number;
  includeMetadata: boolean;
  exportGodot: boolean;
  exportUnity: boolean;
  exportAseprite: boolean;
  unityPpu: number;
}): TagExportPreset {
  return {
    gifLoop: state.gifLoop,
    gifUseCurrentTag: state.gifUseCurrentTag,
    spriteUseCurrentTag: state.spriteUseCurrentTag,
    zipUseCurrentTag: state.zipUseCurrentTag,
    layout: state.layout,
    padding: state.padding,
    gridColumns: state.gridColumns,
    includeMetadata: state.includeMetadata,
    exportGodot: state.exportGodot,
    exportUnity: state.exportUnity,
    exportAseprite: state.exportAseprite,
    unityPpu: state.unityPpu,
  };
}
