import { create } from "zustand";

/** キャンバス上のフローティングパネル ID */
export type FloatPanelId =
  | "colorPreview"
  | "preview100"
  | "layers"
  | "palette"
  | "uiTheme"
  | "aiCorrection";

interface UiLayoutState {
  /** パネルが既定座標にある（REST ボタンを緑表示） */
  floatPanelsAtDefault: boolean;
  setFloatPanelsAtDefault: (on: boolean) => void;
}

export const useUiLayoutStore = create<UiLayoutState>((set) => ({
  floatPanelsAtDefault: false,
  setFloatPanelsAtDefault: (floatPanelsAtDefault) => set({ floatPanelsAtDefault }),
}));
