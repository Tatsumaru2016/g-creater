import { notifyError } from "./notify";
import { t } from "../i18n/runtime";
import {
  clampCanvasForTier,
  isSuspended,
  tierLimits,
  type ProductTier,
  PRODUCT_TIER,
  type SuspendedFeatureId,
  type TierLimits,
} from "./productTier";

export function limits(tier: ProductTier = PRODUCT_TIER): TierLimits {
  return tierLimits(tier);
}

export function featureEnabled(id: SuspendedFeatureId): boolean {
  return !isSuspended(id);
}

export function gateSuspended(id: SuspendedFeatureId): boolean {
  if (featureEnabled(id)) return true;
  notifyError(new Error("errors.featureSuspended"));
  return false;
}

export function gateSave(): boolean {
  if (limits().canSaveProject) return true;
  notifyError(new Error("errors.tierNoSave"));
  return false;
}

export function gateExport(): boolean {
  if (limits().canExport) return true;
  notifyError(new Error("errors.tierNoExport"));
  return false;
}

export function gateOpenProject(): boolean {
  if (limits().canOpenProject) return true;
  notifyError(new Error("errors.tierNoOpen"));
  return false;
}

export function gateAllTagsZip(): boolean {
  if (limits().canAllTagsZip) return true;
  notifyError(new Error("errors.tierNoAllTagsZip"));
  return false;
}

export function gateFrameAdd(currentCount: number): boolean {
  const lim = limits();
  if (currentCount < lim.maxFrames) return true;
  notifyError(new Error("errors.tierFrameLimit"));
  return false;
}

export function gateLayerAdd(currentCount: number): boolean {
  const lim = limits();
  if (currentCount < lim.maxLayers) return true;
  notifyError(new Error("errors.tierLayerLimit"));
  return false;
}

export function gateCanvasSize(w: number, h: number): boolean {
  const lim = limits();
  if (w <= lim.maxCanvasSize && h <= lim.maxCanvasSize) return true;
  notifyError(new Error("errors.tierCanvasLimit"));
  return false;
}

export function gateFolderImport(count: number): boolean {
  const lim = limits();
  if (lim.maxFolderImport <= 0) {
    notifyError(new Error("errors.tierNoFolderImport"));
    return false;
  }
  if (count <= lim.maxFolderImport) return true;
  notifyError(new Error("errors.tierFolderLimit"));
  return false;
}

export function applyTierCanvasClamp(
  w: number,
  h: number,
  tier: ProductTier = PRODUCT_TIER,
): { w: number; h: number } {
  return clampCanvasForTier(w, h, tier);
}
