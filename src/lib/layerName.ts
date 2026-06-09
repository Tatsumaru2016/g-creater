import type { Layer } from "../types";
import type { TranslationKey } from "../i18n/types";

const AUTO_LAYER_RE = /^(?:Layer|レイヤー)\s+(\d+)$/i;

export function parseAutoLayerIndex(name: string): number | null {
  const m = name.trim().match(AUTO_LAYER_RE);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function normalizeLayer(layer: Layer): Layer {
  const blendMode = layer.blendMode ?? "normal";

  if (layer.nameCustomized === true) {
    return { ...layer, blendMode };
  }

  if (layer.nameCustomized === false) {
    return {
      ...layer,
      blendMode,
      name: layer.name ?? "",
    };
  }

  if (layer.autoNamePreset === "flattened") {
    return {
      ...layer,
      blendMode,
      nameCustomized: false,
      autoNamePreset: "flattened",
      name: "",
    };
  }

  if (layer.autoNameIndex != null && layer.autoNameIndex > 0) {
    return {
      ...layer,
      blendMode,
      nameCustomized: false,
      autoNameIndex: layer.autoNameIndex,
      autoNamePreset: "indexed",
      name: "",
    };
  }

  const legacyIndex = parseAutoLayerIndex(layer.name);
  if (legacyIndex != null) {
    return {
      ...layer,
      blendMode,
      nameCustomized: false,
      autoNameIndex: legacyIndex,
      autoNamePreset: "indexed",
      name: "",
    };
  }

  const legacyFlattened =
    layer.name === "統合" || layer.name === "Flattened";
  if (legacyFlattened) {
    return {
      ...layer,
      blendMode,
      nameCustomized: false,
      autoNamePreset: "flattened",
      name: "",
    };
  }

  return { ...layer, blendMode, nameCustomized: true };
}

export function getLayerDisplayName(
  layer: Layer,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string {
  const L = normalizeLayer(layer);
  if (L.nameCustomized) return L.name;
  if (L.autoNamePreset === "flattened") {
    return t("layers.flattenedName");
  }
  return t("defaults.layer", { n: L.autoNameIndex ?? 1 });
}
