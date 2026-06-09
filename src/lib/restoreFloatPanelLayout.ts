import { useEditorStore } from "../store/editorStore";
import { useUiLayoutStore } from "../store/uiLayoutStore";
import { useUiThemeStore } from "../store/uiThemeStore";
import type { FloatPanelId } from "../store/uiLayoutStore";
import {
  FLOAT_PANEL_FALLBACK_WIDTH,
  leftColumnX,
  rightColumnLeftX,
} from "./floatPanelPresetLayout";
import { FLOAT_PANEL_RIGHT_COLUMN_WIDTH } from "./floatPanelLayout";
import {
  FLOAT_PANEL_AI_LIFT,
  FLOAT_PANEL_COLUMN_TOP,
  FLOAT_PANEL_GAP,
  FLOAT_PANEL_HEIGHT,
  FLOAT_PANEL_STACK_GAP,
} from "./floatPanelLayout";

function measurePanelBox(
  bounds: HTMLElement,
  id: FloatPanelId,
): { width: number; height: number } {
  const el = bounds.querySelector<HTMLElement>(`[data-float-panel="${id}"]`);
  if (!el) {
    return {
      width: FLOAT_PANEL_FALLBACK_WIDTH[id],
      height: FLOAT_PANEL_HEIGHT[id as keyof typeof FLOAT_PANEL_HEIGHT] ?? 200,
    };
  }
  const rect = el.getBoundingClientRect();
  return {
    width: rect.width >= 1 ? rect.width : FLOAT_PANEL_FALLBACK_WIDTH[id],
    height:
      rect.height >= 1
        ? rect.height
        : FLOAT_PANEL_HEIGHT[id as keyof typeof FLOAT_PANEL_HEIGHT] ?? 200,
  };
}

/**
 * 参考レイアウト（描画色・AI補正・パレット＝左列、レイヤー・実寸＝右列）の
 * 決まった座標を返す。
 */
export function computeDefaultFloatPanelPositions(
  bounds: HTMLElement,
): Partial<Record<FloatPanelId, { x: number; y: number }>> {
  const boundsRect = bounds.getBoundingClientRect();
  const { showRulerY } = useEditorStore.getState();
  const leftX = leftColumnX(showRulerY);

  const columnTop = FLOAT_PANEL_COLUMN_TOP;
  let leftY = columnTop;
  const color = measurePanelBox(bounds, "colorPreview");
  const positions: Partial<Record<FloatPanelId, { x: number; y: number }>> = {
    colorPreview: { x: leftX, y: leftY },
  };
  leftY += color.height + FLOAT_PANEL_STACK_GAP - FLOAT_PANEL_AI_LIFT;

  const ai = measurePanelBox(bounds, "aiCorrection");
  positions.aiCorrection = { x: leftX, y: leftY };
  leftY += ai.height + FLOAT_PANEL_GAP;

  const palette = measurePanelBox(bounds, "palette");
  positions.palette = { x: leftX, y: leftY };

  const layers = measurePanelBox(bounds, "layers");
  const rightColumnWidth = Math.max(
    layers.width,
    FLOAT_PANEL_RIGHT_COLUMN_WIDTH,
  );
  const rightX = rightColumnLeftX(boundsRect.width, rightColumnWidth);
  positions.layers = {
    x: rightX,
    y: columnTop,
  };

  positions.preview100 = {
    x: rightX,
    y: columnTop + layers.height + FLOAT_PANEL_STACK_GAP,
  };

  positions.uiTheme = {
    x: leftX + color.width + FLOAT_PANEL_GAP,
    y: columnTop,
  };

  return positions;
}

/** 計測済みの bounds に既定座標を書き込む。レイアウト未確定時は false */
export function applyDefaultFloatPanelPositions(bounds: HTMLElement): boolean {
  const boundsRect = bounds.getBoundingClientRect();
  if (boundsRect.width < 2 || boundsRect.height < 2) return false;

  const colorEl = bounds.querySelector<HTMLElement>(
    '[data-float-panel="colorPreview"]',
  );
  if (colorEl) {
    const cr = colorEl.getBoundingClientRect();
    if (cr.width < 1 || cr.height < 1) return false;
  }

  const positions = computeDefaultFloatPanelPositions(bounds);

  useEditorStore.setState({
    colorPreviewPosition: positions.colorPreview ?? null,
    aiCorrectionPanelPosition: positions.aiCorrection ?? null,
    previewPosition: positions.preview100 ?? null,
    layersPanelPosition: positions.layers ?? null,
    palettePanelPosition: positions.palette ?? null,
  });

  if (positions.uiTheme) {
    useUiThemeStore.getState().setAppearancePosition(positions.uiTheme);
  }

  useUiLayoutStore.getState().setFloatPanelsAtDefault(true);
  return true;
}

/** 手動でパネルを動かしたあと（REST の選択状態を解除） */
export function markFloatPanelsCustomized(): void {
  useUiLayoutStore.getState().setFloatPanelsAtDefault(false);
}

/** 各フローティングパネルを既定位置へ戻す（「パネル再表示」） */
export function restoreFloatPanelsToDefaultLayout() {
  const bounds = document.querySelector<HTMLElement>(".editor-center");
  if (!bounds) return;
  applyDefaultFloatPanelPositions(bounds);
}
