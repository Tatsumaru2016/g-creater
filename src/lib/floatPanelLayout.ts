import type { CSSProperties } from "react";
import { RULER_BAND_SIZE } from "./canvasRulers";

/** 左端からの X（ツールレールの外側） */
export const FLOAT_PANEL_LEFT = 12;
/** 縦ルーラー帯の右端から左列パネルまでの余白 */
export const FLOAT_PANEL_LEFT_RULER_GAP = 14;
/** 縦ルーラー表示時の左列 X */
export const FLOAT_PANEL_LEFT_WITH_RULER =
  RULER_BAND_SIZE + FLOAT_PANEL_LEFT_RULER_GAP;
/** 右端の基本余白 */
export const FLOAT_PANEL_RIGHT = 12;
/** キャンバス縦スクロールバー分を含めた右列の右端余白 */
export const FLOAT_PANEL_RIGHT_SCROLL_GAP = 14;
/** 右列パネル用の右端 inset（パネル右端＝ビューポート端 − この値） */
export const FLOAT_PANEL_RIGHT_COLUMN_INSET =
  FLOAT_PANEL_RIGHT + FLOAT_PANEL_RIGHT_SCROLL_GAP;
/** 右列の既定幅（レイヤー・実寸の左端を揃える） */
export const FLOAT_PANEL_RIGHT_COLUMN_WIDTH = 280;

export const FLOAT_PANEL_GAP = 10;
/** 隣接パネル間の標準余白（描画色↔AI補正、レイヤー↔実寸） */
export const FLOAT_PANEL_STACK_GAP = FLOAT_PANEL_GAP;
/** AI補正だけ少し上へ（描画色下の余白を詰める） */
export const FLOAT_PANEL_AI_LIFT = 4;
/** 左上 HUD ピルの下（従来の基準余白） */
export const FLOAT_PANEL_TOP_START = 48;
/** 描画色・レイヤー列の上端（上部余白の半分だけ上へ） */
export const FLOAT_PANEL_COLUMN_TOP = FLOAT_PANEL_TOP_START / 2;

/** 起動時の縦積み用・おおよその外枠高さ (px) */
export const FLOAT_PANEL_HEIGHT = {
  colorPreview: 158,
  palette: 360,
  layers: 228,
  preview100: 210,
  uiTheme: 400,
  aiCorrection: 280,
} as const;

/** 起動時 CSS 用の縦積み見積もり（実際の折りたたみ高さに近い値） */
export const FLOAT_PANEL_LAYOUT_STACK = {
  colorPreview: 136,
  layers: 252,
  aiCorrection: 44,
} as const;

type PanelKey = keyof typeof FLOAT_PANEL_HEIGHT;

function topBelow(...above: PanelKey[]): number {
  let y = FLOAT_PANEL_TOP_START;
  for (const key of above) {
    y += FLOAT_PANEL_HEIGHT[key] + FLOAT_PANEL_GAP;
  }
  return y;
}

function leftStackStyle(
  top: number,
  left = FLOAT_PANEL_LEFT_WITH_RULER,
): CSSProperties {
  return {
    top,
    left,
    right: "auto",
    bottom: "auto",
  };
}

/** 右寄せの初期位置（left/top のみ。right 指定はドラッグ時にずれる） */
function rightStackStyle(
  top: number,
  estimatedWidth = FLOAT_PANEL_RIGHT_COLUMN_WIDTH,
): CSSProperties {
  return {
    top,
    left: `max(${FLOAT_PANEL_LEFT}px, calc(100% - ${estimatedWidth}px - ${FLOAT_PANEL_RIGHT_COLUMN_INSET}px))`,
    right: "auto",
    bottom: "auto",
  };
}

/** キャンバス上フローティングパネルの初期位置 */
function leftStackBelowColor(): number {
  return (
    FLOAT_PANEL_COLUMN_TOP +
    FLOAT_PANEL_LAYOUT_STACK.colorPreview +
    FLOAT_PANEL_STACK_GAP -
    FLOAT_PANEL_AI_LIFT
  );
}

function rightStackBelowLayers(): number {
  return (
    FLOAT_PANEL_COLUMN_TOP +
    FLOAT_PANEL_LAYOUT_STACK.layers +
    FLOAT_PANEL_STACK_GAP
  );
}

export const floatPanelDefaults = {
  colorPreview: () => leftStackStyle(FLOAT_PANEL_COLUMN_TOP),
  layers: () =>
    rightStackStyle(FLOAT_PANEL_COLUMN_TOP, FLOAT_PANEL_RIGHT_COLUMN_WIDTH),
  preview100: () =>
    rightStackStyle(
      rightStackBelowLayers(),
      FLOAT_PANEL_RIGHT_COLUMN_WIDTH,
    ),
  /** 左列の横（画面内に収まりやすい位置） */
  uiTheme: () => ({
    top: FLOAT_PANEL_COLUMN_TOP,
    left: FLOAT_PANEL_LEFT_WITH_RULER + 156,
    right: "auto",
    bottom: "auto",
  }),
  /** 左列・AI補正の下 */
  palette: () =>
    leftStackStyle(
      leftStackBelowColor() +
        FLOAT_PANEL_LAYOUT_STACK.aiCorrection +
        FLOAT_PANEL_STACK_GAP,
    ),
  /** 描画色プレビューの直下（間隔は従来どおり） */
  aiCorrection: () => leftStackStyle(leftStackBelowColor()),
} as const;
