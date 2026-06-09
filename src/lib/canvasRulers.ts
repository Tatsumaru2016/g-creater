/** Ruler band thickness (must match `.canvas-ruler-*` in styles.css). */
export const RULER_BAND_SIZE = 18;

export interface CanvasRulerMetrics {
  artW: number;
  artH: number;
  stepX: number;
  stepY: number;
  /** Pixel column 0 on the horizontal ruler canvas (CSS px). */
  x0: number;
  /** Pixel row 0 on the vertical ruler canvas (CSS px). */
  y0: number;
}

const NICE_INTERVALS = [1, 2, 5, 10, 20, 25, 50, 100, 200] as const;

function closestNiceInterval(value: number): number {
  return NICE_INTERVALS.reduce(
    (best, n) => (Math.abs(n - value) < Math.abs(best - value) ? n : best),
    NICE_INTERVALS[0],
  );
}

/**
 * Label / sub-tick spacing in art pixels (Paint.NET-like).
 * - 等倍 (step≈1): 100 ごとに数字、10 ごとに補助目盛
 * - 600%〜2400% (step≈6〜24): 10 ごとに数字、5 ごとに補助目盛
 */
function resolveTickLabelInterval(stepCss: number): {
  majorEvery: number;
  midEvery: number;
} {
  const step = Math.max(stepCss, 0.05);
  const targetCss = step >= 3 ? 60 : 100;
  let majorEvery = closestNiceInterval(
    Math.max(1, targetCss / step),
  );

  // 高倍率では間隔を細かくしすぎない（2400% でも 0,10,20,30…）
  if (step >= 3 && majorEvery < 10) {
    majorEvery = 10;
  }

  let midEvery = 10;
  if (majorEvery <= 10) {
    midEvery = step >= 6 ? 5 : majorEvery >= 5 ? 5 : 1;
  } else if (majorEvery <= 50) {
    midEvery = 5;
  }

  return { majorEvery, midEvery };
}

/** CSS pixels per art pixel; prefer layout when it matches store zoom. */
function resolveRulerStep(
  artW: number,
  artH: number,
  zoom: number,
  cr: DOMRect,
): number {
  const z = Math.max(0.05, zoom);
  if (artW <= 0 || artH <= 0) return z;

  const lx = cr.width / artW;
  const ly = cr.height / artH;
  const layoutUniform = Math.abs(lx - ly) < 0.35;
  const layoutMatchesZoom =
    layoutUniform && Math.abs(lx - z) < 0.35 && Math.abs(ly - z) < 0.35;

  if (layoutMatchesZoom) return (lx + ly) / 2;
  if (layoutUniform) return (lx + ly) / 2;
  return z;
}

/** Insets of the fixed ruler bands inside the scroll viewport (CSS px). */
export function rulerViewportInsets(showRulerX: boolean, showRulerY: boolean): {
  top: number;
  left: number;
} {
  return {
    top: showRulerX ? RULER_BAND_SIZE : 0,
    left: showRulerY ? RULER_BAND_SIZE : 0,
  };
}

/**
 * Map art pixel 0 to ruler canvas coordinates.
 * Prefer each ruler canvas rect when mounted; fall back to viewport insets.
 */
export function measureCanvasRulers(
  viewport: HTMLElement,
  canvas: HTMLCanvasElement,
  artW: number,
  artH: number,
  zoom: number,
  showRulerX: boolean,
  showRulerY: boolean,
  rulerX?: HTMLCanvasElement | null,
  rulerY?: HTMLCanvasElement | null,
): CanvasRulerMetrics {
  const cr = canvas.getBoundingClientRect();
  const vr = viewport.getBoundingClientRect();
  const step = resolveRulerStep(artW, artH, zoom, cr);
  const xr = rulerX?.getBoundingClientRect();
  const yr = rulerY?.getBoundingClientRect();
  const x0 =
    xr != null ? cr.left - xr.left : cr.left - vr.left;
  const y0 =
    yr != null ? cr.top - yr.top : cr.top - vr.top;

  return {
    artW,
    artH,
    stepX: step,
    stepY: step,
    x0,
    y0,
  };
}

type TickKind = "minor" | "mid" | "major" | "origin";

function tickKind(
  value: number,
  labelEvery: number,
  midEvery: number,
): TickKind {
  if (value === 0) return "origin";
  if (value % labelEvery === 0) return "major";
  if (value % midEvery === 0) return "mid";
  return "minor";
}

function visibleArtRange(
  bandSize: number,
  origin: number,
  step: number,
  artSize: number,
): { start: number; end: number } {
  if (artSize <= 0 || step <= 0.05 || bandSize <= 0) {
    return { start: 0, end: -1 };
  }

  // Art indices whose ticks land inside the ruler band [0, bandSize].
  const start = Math.max(0, Math.ceil(-origin / step - 1e-9));
  const end = Math.min(
    artSize - 1,
    Math.floor((bandSize - origin) / step + 1e-9),
  );

  return { start, end };
}

/** Sync backing-store size to the CSS layout box (DPR-aware). */
export function syncRulerCanvasBackingStore(
  canvas: HTMLCanvasElement,
  dpr: number,
): { w: number; h: number } {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const bw = Math.max(1, Math.floor(w * dpr));
  const bh = Math.max(1, Math.floor(h * dpr));
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  return { w, h };
}

type RulerColors = {
  bg: string;
  baseline: string;
  minor: string;
  mid: string;
  major: string;
  label: string;
  origin: string;
  cursorX: string;
  cursorY: string;
};

function drawRulerCursorMark(
  ctx: CanvasRenderingContext2D,
  axis: RulerAxis,
  bandMain: number,
  bandCross: number,
  origin: number,
  step: number,
  artIndex: number,
  artSize: number,
  color: string,
): void {
  if (artIndex < 0 || artIndex >= artSize || step <= 0.05) return;

  const pos = Math.round(origin + artIndex * step) + 0.5;
  const horizontal = axis === "horizontal";
  const along = horizontal ? bandMain : bandCross;
  if (pos < -2 || pos > along + 2) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 2;

  if (horizontal) {
    ctx.fillRect(Math.round(pos) - 1, 0, 3, bandCross);
    ctx.beginPath();
    ctx.moveTo(pos, bandCross - 0.5);
    ctx.lineTo(pos, bandCross - 7);
    ctx.stroke();
  } else {
    ctx.fillRect(0, Math.round(pos) - 1, bandMain, 3);
    ctx.beginPath();
    ctx.moveTo(bandMain - 0.5, pos);
    ctx.lineTo(bandMain - 7, pos);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAxisRuler(
  ctx: CanvasRenderingContext2D,
  axis: RulerAxis,
  bandMain: number,
  bandCross: number,
  origin: number,
  step: number,
  artSize: number,
  colors: RulerColors,
): void {
  if (step <= 0.05) return;

  const { majorEvery, midEvery } = resolveTickLabelInterval(step);
  const font = "10px JetBrains Mono, monospace";
  const horizontal = axis === "horizontal";

  ctx.clearRect(0, 0, bandMain, bandCross);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, bandMain, bandCross);
  ctx.strokeStyle = colors.baseline;
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(0, bandCross - 0.5);
    ctx.lineTo(bandMain, bandCross - 0.5);
  } else {
    ctx.moveTo(bandMain - 0.5, 0);
    ctx.lineTo(bandMain - 0.5, bandCross);
  }
  ctx.stroke();

  const bandAlong = horizontal ? bandMain : bandCross;
  const { start, end } = visibleArtRange(bandAlong, origin, step, artSize);

  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = horizontal ? "alphabetic" : "middle";

  for (let px = start; px <= end; px++) {
    const pos = Math.round(origin + px * step) + 0.5;
    if (pos < -2 || pos > bandAlong + 2) continue;

    const kind = tickKind(px, majorEvery, midEvery);
    const tickLen =
      kind === "origin"
        ? horizontal
          ? bandCross
          : bandMain
        : kind === "major"
          ? 10
          : kind === "mid"
            ? 8
            : 5;

    ctx.strokeStyle =
      kind === "origin"
        ? colors.origin
        : kind === "major"
          ? colors.major
          : kind === "mid"
            ? colors.mid
            : colors.minor;

    ctx.beginPath();
    if (horizontal) {
      ctx.moveTo(pos, bandCross - tickLen);
      ctx.lineTo(pos, bandCross);
    } else {
      ctx.moveTo(bandMain - tickLen, pos);
      ctx.lineTo(bandMain, pos);
    }
    ctx.stroke();

    if (kind === "major" || kind === "origin") {
      ctx.fillStyle = colors.label;
      if (horizontal) {
        ctx.fillText(String(px), pos + 2, bandCross - 2);
      } else {
        ctx.fillText(String(px), 2, pos);
      }
    }
  }

  if (artSize > 0) {
    const edge = Math.round(origin + artSize * step) + 0.5;
    if (edge >= 0 && edge <= bandAlong + 1) {
      ctx.strokeStyle = colors.major;
      ctx.beginPath();
      if (horizontal) {
        ctx.moveTo(edge, bandCross - 10);
        ctx.lineTo(edge, bandCross);
      } else {
        ctx.moveTo(bandMain - 10, edge);
        ctx.lineTo(bandMain, edge);
      }
      ctx.stroke();
    }
  }
}

export function drawHorizontalRuler(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  metrics: CanvasRulerMetrics,
  colors: RulerColors,
  cursorX?: number | null,
): void {
  drawAxisRuler(ctx, "horizontal", w, h, metrics.x0, metrics.stepX, metrics.artW, colors);
  if (cursorX != null) {
    drawRulerCursorMark(
      ctx,
      "horizontal",
      w,
      h,
      metrics.x0,
      metrics.stepX,
      cursorX,
      metrics.artW,
      colors.cursorX,
    );
  }
}

export function drawVerticalRuler(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  metrics: CanvasRulerMetrics,
  colors: RulerColors,
  cursorY?: number | null,
): void {
  drawAxisRuler(ctx, "vertical", w, h, metrics.y0, metrics.stepY, metrics.artH, colors);
  if (cursorY != null) {
    drawRulerCursorMark(
      ctx,
      "vertical",
      w,
      h,
      metrics.y0,
      metrics.stepY,
      cursorY,
      metrics.artH,
      colors.cursorX,
    );
  }
}
