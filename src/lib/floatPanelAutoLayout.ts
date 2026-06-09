import {
  FLOAT_PANEL_LEFT,
  FLOAT_PANEL_RIGHT,
} from "./floatPanelLayout";
import { RULER_BAND_SIZE } from "./canvasRulers";
import type { FloatPanelId } from "../store/uiLayoutStore";

const GAP = 10;
/** レイヤーパネルと実寸プレビューの間 */
const GAP_BELOW_LAYERS = 12;
const TOP_START = 48;
const BOTTOM_PAD = 16;
const EDGE_PAD = 8;

export type FloatPanelColumn = "left" | "right" | "bottom";

export interface FloatPanelSlot {
  id: FloatPanelId;
  column: FloatPanelColumn;
  order: number;
}

export const FLOAT_PANEL_SLOTS: FloatPanelSlot[] = [
  { id: "colorPreview", column: "left", order: 0 },
  { id: "aiCorrection", column: "left", order: 1 },
  { id: "palette", column: "left", order: 2 },
  { id: "layers", column: "right", order: 0 },
  { id: "preview100", column: "right", order: 1 },
  { id: "uiTheme", column: "right", order: 2 },
];

export interface MeasuredFloatPanel {
  id: FloatPanelId;
  width: number;
  height: number;
  column: FloatPanelColumn;
  order: number;
}

export interface AvoidRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function bandsOverlapX(
  x: number,
  w: number,
  r: AvoidRect,
  pad: number,
): boolean {
  return x - pad < r.right && x + w + pad > r.left;
}

function bandsOverlapY(
  y: number,
  h: number,
  r: AvoidRect,
  pad: number,
): boolean {
  return y - pad < r.bottom && y + h + pad > r.top;
}

/** Lowest Y so panel at (x, w) clears horizontal avoid bands (e.g. top ruler). */
function minYForXBand(
  x: number,
  w: number,
  avoidRects: AvoidRect[],
  baseMinY: number,
): number {
  let minY = baseMinY;
  for (const r of avoidRects) {
    if (bandsOverlapX(x, w, r, GAP)) {
      minY = Math.max(minY, r.bottom + GAP);
    }
  }
  return minY;
}

/** Leftmost X so panel at (y, h) clears vertical avoid bands (e.g. left ruler). */
function minXForYBand(
  y: number,
  h: number,
  avoidRects: AvoidRect[],
  baseMinX: number,
): number {
  let minX = baseMinX;
  for (const r of avoidRects) {
    if (bandsOverlapY(y, h, r, GAP)) {
      minX = Math.max(minX, r.right + GAP);
    }
  }
  return minX;
}

function clampPosition(
  x: number,
  y: number,
  w: number,
  h: number,
  boundsWidth: number,
  boundsHeight: number,
): { x: number; y: number } {
  return {
    x: Math.max(EDGE_PAD, Math.min(x, boundsWidth - EDGE_PAD - w)),
    y: Math.max(EDGE_PAD, Math.min(y, boundsHeight - EDGE_PAD - h)),
  };
}

/** Nudge so the panel box does not overlap ruler / canvas avoid bands. */
function avoidBands(
  x: number,
  y: number,
  w: number,
  h: number,
  avoidRects: AvoidRect[],
  boundsWidth: number,
  boundsHeight: number,
): { x: number; y: number } {
  let cx = x;
  let cy = y;
  cy = minYForXBand(cx, w, avoidRects, cy);
  cx = minXForYBand(cy, h, avoidRects, cx);
  cy = minYForXBand(cx, w, avoidRects, cy);
  return clampPosition(cx, cy, w, h, boundsWidth, boundsHeight);
}

export function computeFloatPanelLayout(
  boundsWidth: number,
  boundsHeight: number,
  panels: MeasuredFloatPanel[],
  canvasRect?: AvoidRect,
  extraAvoidRects: AvoidRect[] = [],
  options?: { showRulerY?: boolean },
): Partial<Record<FloatPanelId, { x: number; y: number }>> {
  const positions: Partial<Record<FloatPanelId, { x: number; y: number }>> = {};
  /** Ruler bands only — canvas overlap is allowed for floating panels. */
  const layoutAvoids = extraAvoidRects;
  const showRulerY = options?.showRulerY ?? false;
  const leftColumnX = minXForYBand(
    TOP_START,
    480,
    layoutAvoids,
    showRulerY ? RULER_BAND_SIZE + GAP : FLOAT_PANEL_LEFT,
  );

  const bottomPanels = panels
    .filter((p) => p.column === "bottom")
    .sort((a, b) => a.order - b.order);
  const leftPanels = panels
    .filter((p) => p.column === "left")
    .sort((a, b) => a.order - b.order);
  const rightPanels = panels
    .filter((p) => p.column === "right")
    .sort((a, b) => a.order - b.order);

  const bottomBlockH =
    bottomPanels.length > 0
      ? Math.max(...bottomPanels.map((p) => p.height)) + BOTTOM_PAD
      : 0;

  let bottomY = boundsHeight - bottomBlockH;
  if (bottomY < TOP_START) bottomY = TOP_START;

  let bottomX = FLOAT_PANEL_LEFT;
  for (const p of bottomPanels) {
    const raw = {
      x: Math.max(EDGE_PAD, bottomX),
      y: Math.max(EDGE_PAD, bottomY),
    };
    positions[p.id] = avoidBands(
      raw.x,
      raw.y,
      p.width,
      p.height,
      layoutAvoids,
      boundsWidth,
      boundsHeight,
    );
    bottomX += p.width + GAP;
  }

  const leftLimitY = bottomPanels.length > 0 ? bottomY - GAP : boundsHeight - EDGE_PAD;
  const leftX = leftColumnX;
  const rightFallbackX = (w: number) =>
    Math.max(EDGE_PAD, boundsWidth - w - FLOAT_PANEL_RIGHT);
  const rightSafeMinX = canvasRect ? canvasRect.right + GAP : EDGE_PAD;

  const canUseRightOfCanvas = (w: number) =>
    !canvasRect || rightFallbackX(w) >= rightSafeMinX;

  let leftY = minYForXBand(leftX, leftPanels[0]?.width ?? 0, layoutAvoids, TOP_START);
  for (const p of leftPanels) {
    leftY = minYForXBand(leftX, p.width, layoutAvoids, leftY);
    if (leftY + p.height > leftLimitY) {
      leftY = Math.max(EDGE_PAD, leftLimitY - p.height);
    }
    positions[p.id] = avoidBands(
      leftX,
      leftY,
      p.width,
      p.height,
      layoutAvoids,
      boundsWidth,
      boundsHeight,
    );
    leftY = positions[p.id]!.y + p.height + GAP;
  }

  const firstRightW = rightPanels[0]?.width ?? 0;
  let rightY = minYForXBand(
    rightFallbackX(firstRightW),
    firstRightW,
    layoutAvoids,
    TOP_START,
  );
  for (const p of rightPanels) {
    const gapAfter = p.id === "layers" ? GAP_BELOW_LAYERS : GAP;
    const rightX = rightFallbackX(p.width);
    rightY = minYForXBand(rightX, p.width, layoutAvoids, rightY);

    const canFitRight =
      rightY + p.height <= boundsHeight - EDGE_PAD && canUseRightOfCanvas(p.width);
    if (canFitRight) {
      positions[p.id] = avoidBands(
        rightX,
        rightY,
        p.width,
        p.height,
        layoutAvoids,
        boundsWidth,
        boundsHeight,
      );
      rightY = positions[p.id]!.y + p.height + gapAfter;
      continue;
    }

    const canFitLeft = leftY + p.height <= leftLimitY;
    if (canFitLeft) {
      positions[p.id] = avoidBands(
        leftX,
        leftY,
        p.width,
        p.height,
        layoutAvoids,
        boundsWidth,
        boundsHeight,
      );
      leftY = positions[p.id]!.y + p.height + GAP;
      continue;
    }

    const clampedY = Math.max(EDGE_PAD, boundsHeight - EDGE_PAD - p.height);
    positions[p.id] = avoidBands(
      rightX,
      clampedY,
      p.width,
      p.height,
      layoutAvoids,
      boundsWidth,
      boundsHeight,
    );
    rightY = positions[p.id]!.y + p.height + gapAfter;
  }

  return positions;
}

export function slotForPanel(id: FloatPanelId): FloatPanelSlot {
  return FLOAT_PANEL_SLOTS.find((s) => s.id === id)!;
}
