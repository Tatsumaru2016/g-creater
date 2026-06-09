import { useEditorStore } from "../store/editorStore";
import { useUiThemeStore } from "../store/uiThemeStore";
/** 手動配置だけ解除（CSS 既定位置に戻る） */
export function resetManualFloatPanelPositions() {
  useEditorStore.setState({
    colorPreviewPosition: null,
    aiCorrectionPanelPosition: null,
    previewPosition: null,
    layersPanelPosition: null,
    palettePanelPosition: null,
  });
  useUiThemeStore.getState().resetAppearancePosition();
}

/** 手動配置＋保存サイズも初期化 */
export function resetAllFloatPanelPositions() {
  useEditorStore.setState({
    colorPreviewPosition: null,
    aiCorrectionPanelPosition: null,
    previewPosition: null,
    layersPanelPosition: null,
    layersPanelSize: null,
    palettePanelPosition: null,
    palettePanelSize: null,
  });
  useUiThemeStore.getState().resetAppearancePosition();
}
