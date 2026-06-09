/** Product SKU: web demo, feature-limited trial app, paid full app. */

export type ProductTier = "webDemo" | "trial" | "full";

export const PRODUCT_TIER = resolveProductTier();

export const SUSPENDED_FEATURES = {
  aiGenerate: true,
  collab: true,
  popoutPreview: true,
  penPressure: true,
  bezierTool: true,
  partSyncAll: true,
} as const;

export type SuspendedFeatureId = keyof typeof SUSPENDED_FEATURES;

export interface TierLimits {
  maxCanvasSize: number;
  maxFrames: number;
  maxLayers: number;
  maxFolderImport: number;
  canSaveProject: boolean;
  canExport: boolean;
  canAllTagsZip: boolean;
  canOpenProject: boolean;
  canAutosave: boolean;
}

const LIMITS: Record<ProductTier, TierLimits> = {
  webDemo: {
    maxCanvasSize: 32,
    maxFrames: 4,
    maxLayers: 1,
    maxFolderImport: 0,
    canSaveProject: false,
    canExport: false,
    canAllTagsZip: false,
    canOpenProject: false,
    canAutosave: false,
  },
  trial: {
    maxCanvasSize: 128,
    maxFrames: 48,
    maxLayers: 8,
    maxFolderImport: 60,
    canSaveProject: true,
    canExport: true,
    canAllTagsZip: false,
    canOpenProject: true,
    canAutosave: true,
  },
  full: {
    maxCanvasSize: 256,
    maxFrames: 999,
    maxLayers: 99,
    maxFolderImport: 200,
    canSaveProject: true,
    canExport: true,
    canAllTagsZip: true,
    canOpenProject: true,
    canAutosave: true,
  },
};

function tierFromViteMode(mode: string): ProductTier | null {
  if (mode === "web-demo") return "webDemo";
  if (mode === "trial") return "trial";
  if (mode === "full") return "full";
  return null;
}

export function resolveProductTier(): ProductTier {
  const raw = import.meta.env.VITE_PRODUCT_TIER as string | undefined;
  if (raw === "webDemo" || raw === "trial" || raw === "full") return raw;
  const fromMode = tierFromViteMode(import.meta.env.MODE);
  if (fromMode) return fromMode;
  if (import.meta.env.DEV) return "full";
  return "webDemo";
}

export function tierLimits(tier: ProductTier = PRODUCT_TIER): TierLimits {
  return LIMITS[tier];
}

export function isSuspended(id: SuspendedFeatureId): boolean {
  return SUSPENDED_FEATURES[id];
}

export function isWebDemo(tier: ProductTier = PRODUCT_TIER): boolean {
  return tier === "webDemo";
}

export function isTrialApp(tier: ProductTier = PRODUCT_TIER): boolean {
  return tier === "trial";
}

export function isFullApp(tier: ProductTier = PRODUCT_TIER): boolean {
  return tier === "full";
}

export function clampCanvasForTier(
  w: number,
  h: number,
  tier: ProductTier = PRODUCT_TIER,
): { w: number; h: number } {
  const max = tierLimits(tier).maxCanvasSize;
  return {
    w: Math.min(max, Math.max(1, w)),
    h: Math.min(max, Math.max(1, h)),
  };
}

/** Public trial installer URL (replace when hosting). */
export const TRIAL_DOWNLOAD_URL =
  import.meta.env.VITE_TRIAL_DOWNLOAD_URL ||
  (import.meta.env.DEV ? "http://localhost:5174" : "#download-trial");
