export const PALETTE_PANEL_SIZE_DEFAULT = {
  // デフォルトは“キャンバスが見切れずに済む”こと優先で縮める
  width: 320,
  height: 380,
} as const;

export const PALETTE_PANEL_SIZE_MIN = {
  width: 270,
  height: 320,
} as const;

export const PALETTE_PANEL_SIZE_MAX_RATIO = {
  width: 0.92,
  height: 0.88,
} as const;
