import { RULER_BAND_SIZE } from "./canvasRulers";
import {
  computeFloatPanelLayout,
  slotForPanel,
  type AvoidRect,
  type MeasuredFloatPanel,
} from "./floatPanelAutoLayout";
import { useEditorStore } from "../store/editorStore";
import type { FloatPanelId } from "../store/uiLayoutStore";

const PANEL_SELECTOR = "[data-float-panel]";

/** Ruler bands inside `.canvas-viewport`, in bounds-local coordinates. */
export function measureRulerAvoidRectsInBounds(
  bounds: HTMLElement,
  boundsRect: DOMRect,
): AvoidRect[] {
  const { showRulerX, showRulerY } = useEditorStore.getState();
  if (!showRulerX && !showRulerY) return [];

  const shell =
    bounds.querySelector<HTMLElement>(".canvas-viewport-shell") ??
    bounds.querySelector<HTMLElement>(".canvas-viewport");
  if (!shell) return [];

  const sr = shell.getBoundingClientRect();
  const ox = sr.left - boundsRect.left;
  const oy = sr.top - boundsRect.top;
  const rects: AvoidRect[] = [];

  if (showRulerX) {
    rects.push({
      left: ox + (showRulerY ? RULER_BAND_SIZE : 0),
      top: oy,
      right: ox + sr.width,
      bottom: oy + RULER_BAND_SIZE,
    });
  }
  if (showRulerY) {
    rects.push({
      left: ox,
      top: oy + (showRulerX ? RULER_BAND_SIZE : 0),
      right: ox + RULER_BAND_SIZE,
      bottom: oy + sr.height,
    });
  }

  return rects;
}

/** キャンバス領域内のフローティングパネルを計測して自動整列座標を返す */
export function measureFloatPanelLayoutInBounds(
  bounds: HTMLElement,
): Partial<Record<FloatPanelId, { x: number; y: number }>> {
  const measured: MeasuredFloatPanel[] = [];

  bounds.querySelectorAll<HTMLElement>(PANEL_SELECTOR).forEach((el) => {
    const id = el.dataset.floatPanel as FloatPanelId | undefined;
    if (!id) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const slot = slotForPanel(id);
    measured.push({
      id,
      width: rect.width,
      height: rect.height,
      column: slot.column,
      order: slot.order,
    });
  });

  if (measured.length === 0) return {};

  const boundsRect = bounds.getBoundingClientRect();
  let canvasRect: AvoidRect | undefined;
  const canvasStage = bounds.querySelector<HTMLElement>(".canvas-stage");
  if (canvasStage) {
    const canvasBox = canvasStage.getBoundingClientRect();
    canvasRect = {
      left: canvasBox.left - boundsRect.left,
      top: canvasBox.top - boundsRect.top,
      right: canvasBox.right - boundsRect.left,
      bottom: canvasBox.bottom - boundsRect.top,
    };
  }

  const rulerAvoidRects = measureRulerAvoidRectsInBounds(bounds, boundsRect);
  const { showRulerY } = useEditorStore.getState();

  return computeFloatPanelLayout(
    boundsRect.width,
    boundsRect.height,
    measured,
    canvasRect,
    rulerAvoidRects,
    { showRulerY },
  );
}
