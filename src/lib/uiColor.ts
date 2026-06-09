import type { UiTheme } from "../types/uiTheme";

export function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function hexToRgba(hex: string, alpha: number): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return hex;
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb.r},${rgb.g},${rgb.b},${a})`;
}

export function relativeLuminance(hex: string): number {
  const rgb = parseHexColor(hex);
  if (!rgb) return 0;
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const r = linear(rgb.r);
  const g = linear(rgb.g);
  const b = linear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = parseHexColor(hexA);
  const b = parseHexColor(hexB);
  if (!a || !b) return hexA;
  const u = Math.max(0, Math.min(1, t));
  const channel = (x: number, y: number) =>
    Math.round(x + (y - x) * u)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
}

/** Lower panel opacity lets the backdrop show through — strengthen text contrast. */
export function getPanelAwareTextColors(theme: UiTheme): {
  text: string;
  textMuted: string;
} {
  const light = isLightUiTheme(theme);
  const boost = Math.max(0, Math.min(1, (1 - theme.panelOpacity) / 0.8));

  if (boost <= 0) {
    return { text: theme.textColor, textMuted: theme.textMutedColor };
  }

  const textContrast = light ? "#0a0e18" : "#ffffff";
  const mutedContrast = light ? "#2a3344" : "#e8edf8";

  return {
    text: mixHex(theme.textColor, textContrast, boost * (light ? 0.52 : 0.3)),
    textMuted: mixHex(
      theme.textMutedColor,
      mutedContrast,
      boost * (light ? 0.6 : 0.42),
    ),
  };
}

export function isLightUiTheme(theme: UiTheme): boolean {
  return relativeLuminance(theme.panelBg) > 0.45;
}

export function getCanvasGridColors(theme: UiTheme): {
  minor: string;
  major: string;
} {
  if (isLightUiTheme(theme)) {
    return {
      minor: "rgba(107, 114, 128, 0.55)",
      major: "rgba(71, 79, 94, 0.78)",
    };
  }
  return {
    minor: "rgba(255, 255, 255, 0.1)",
    major: "rgba(255, 255, 255, 0.18)",
  };
}

/** Center cross line color on canvas/rulers (red base, theme-adjusted). */
export function getCanvasCenterLineColor(theme: UiTheme): string {
  return isLightUiTheme(theme)
    ? "rgba(200, 40, 40, 0.9)"
    : "rgba(255, 92, 92, 0.9)";
}

export interface CanvasRulerColors {
  bg: string;
  baseline: string;
  minor: string;
  mid: string;
  major: string;
  label: string;
  origin: string;
  cursorX: string;
  cursorY: string;
}

/** Ruler colors from theme only (opaque; not tied to panelOpacity or uiOpacity). */
export function getCanvasRulerColors(theme: UiTheme): CanvasRulerColors {
  const light = isLightUiTheme(theme);
  const grid = getCanvasGridColors(theme);

  return {
    bg: hexToRgba(theme.panelBg, 1),
    baseline: hexToRgba(theme.borderColor, light ? 0.5 : 0.6),
    minor: grid.minor,
    mid: hexToRgba(theme.textMutedColor, light ? 0.45 : 0.4),
    major: grid.major,
    label: theme.textColor,
    origin: getCanvasCenterLineColor(theme),
    cursorX: hexToRgba(theme.accentColor, light ? 0.92 : 0.95),
    cursorY: hexToRgba(theme.accentDimColor, light ? 0.88 : 0.9),
  };
}

/** Floating pills on the canvas (zoom, grid, etc.) */
export interface CanvasSelectionColors {
  dimMask: string;
  fillPreview: string;
  fillActive: string;
  strokeOuter: string;
  strokePrimary: string;
  strokePreview: string;
}

/** Marquee selection overlay tuned for light/dark UI and canvas. */
export function getCanvasSelectionColors(theme: UiTheme): CanvasSelectionColors {
  const light = isLightUiTheme(theme);
  const accent = theme.accentColor;
  const accentDim = theme.accentDimColor;
  const accentLum = relativeLuminance(accent);

  const strokePrimary =
    light && accentLum > 0.55
      ? accentDim
      : !light && accentLum < 0.4
        ? accentDim
        : accent;

  if (light) {
    return {
      dimMask: "rgba(30, 41, 59, 0.28)",
      fillPreview: hexToRgba(strokePrimary, 0.18),
      fillActive: hexToRgba(strokePrimary, 0.1),
      strokeOuter: "rgba(255, 255, 255, 0.95)",
      strokePrimary,
      strokePreview: accentDim,
    };
  }

  return {
    dimMask: "rgba(0, 0, 0, 0.42)",
    fillPreview: hexToRgba(strokePrimary, 0.22),
    fillActive: hexToRgba(strokePrimary, 0.12),
    strokeOuter: "rgba(255, 255, 255, 0.9)",
    strokePrimary,
    strokePreview: strokePrimary,
  };
}

export function getCanvasHudColors(theme: UiTheme): {
  bg: string;
  text: string;
  border: string;
} {
  const panelAlpha = theme.panelOpacity;
  const textColors = getPanelAwareTextColors(theme);
  return {
    bg: hexToRgba(theme.panelBg, panelAlpha),
    text: textColors.text,
    border: hexToRgba(theme.borderColor, isLightUiTheme(theme) ? 0.35 : 0.55),
  };
}

export function applyUiThemeToDocument(theme: UiTheme): void {
  const root = document.documentElement;
  const panelAlpha = theme.panelOpacity;
  const light = isLightUiTheme(theme);
  const grid = getCanvasGridColors(theme);
  const centerLine = getCanvasCenterLineColor(theme);
  const ruler = getCanvasRulerColors(theme);
  const hud = getCanvasHudColors(theme);
  const sel = getCanvasSelectionColors(theme);
  const text = getPanelAwareTextColors(theme);

  root.dataset.theme = light ? "light" : "dark";
  root.style.setProperty("--grid-line-minor", grid.minor);
  root.style.setProperty("--grid-line-major", grid.major);
  root.style.setProperty("--center-line", centerLine);
  root.style.setProperty("--hud-bg", hud.bg);
  root.style.setProperty("--hud-text", hud.text);
  root.style.setProperty("--hud-border", hud.border);
  root.style.setProperty("--ruler-bg", ruler.bg);
  root.style.setProperty("--ruler-text", ruler.label);
  root.style.setProperty("--ruler-line", ruler.baseline);
  root.style.setProperty("--ruler-line-minor", ruler.minor);
  root.style.setProperty("--ruler-line-mid", ruler.mid);
  root.style.setProperty("--ruler-line-major", ruler.major);
  root.style.setProperty("--ruler-cursor-x", ruler.cursorX);
  root.style.setProperty("--ruler-cursor-y", ruler.cursorY);
  root.style.setProperty("--selection-dim", sel.dimMask);
  root.style.setProperty("--selection-fill-preview", sel.fillPreview);
  root.style.setProperty("--selection-fill-active", sel.fillActive);
  root.style.setProperty("--selection-stroke-outer", sel.strokeOuter);
  root.style.setProperty("--selection-stroke", sel.strokePrimary);
  root.style.setProperty("--selection-stroke-preview", sel.strokePreview);

  root.style.setProperty("--bg-deep", theme.workspaceBg);
  root.style.setProperty("--bg-panel", hexToRgba(theme.panelBg, panelAlpha));
  root.style.setProperty("--bg-elevated", hexToRgba(theme.elevatedBg, panelAlpha));
  root.style.setProperty(
    "--border",
    hexToRgba(theme.borderColor, Math.min(1, panelAlpha * 0.85 + 0.12)),
  );
  root.style.setProperty(
    "--border-strong",
    hexToRgba(theme.borderColor, Math.min(1, panelAlpha * 0.95 + 0.2)),
  );
  root.style.setProperty("--text", text.text);
  root.style.setProperty("--text-muted", text.textMuted);
  root.style.setProperty("--accent", theme.accentColor);
  root.style.setProperty("--accent-dim", theme.accentDimColor);
  root.style.setProperty("--ui-opacity", String(theme.uiOpacity));
  root.style.setProperty("--canvas-bg", theme.canvasBgColor);
  root.style.setProperty(
    "--canvas-backdrop-opacity",
    String(theme.backdropOpacity),
  );
}

export function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
