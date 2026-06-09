import {
  FLOAT_PANEL_LEFT,
  FLOAT_PANEL_LEFT_WITH_RULER,
  FLOAT_PANEL_RIGHT_COLUMN_INSET,
} from "./floatPanelLayout";
import type { FloatPanelId } from "../store/uiLayoutStore";

/** 計測前のフォールバック幅（styles.css の既定に合わせる） */
export const FLOAT_PANEL_FALLBACK_WIDTH: Record<FloatPanelId, number> = {
  colorPreview: 118,
  aiCorrection: 220,
  palette: 320,
  layers: 280,
  preview100: 200,
  uiTheme: 320,
};

export function leftColumnX(showRulerY: boolean): number {
  return showRulerY ? FLOAT_PANEL_LEFT_WITH_RULER : FLOAT_PANEL_LEFT;
}

export function rightColumnX(boundsWidth: number, panelWidth: number): number {
  return Math.max(8, boundsWidth - panelWidth - FLOAT_PANEL_RIGHT_COLUMN_INSET);
}

/** 右列の左端 X（レイヤー幅基準・実寸はここに揃える） */
export function rightColumnLeftX(
  boundsWidth: number,
  columnWidth: number,
): number {
  return rightColumnX(boundsWidth, columnWidth);
}
