import { useRef } from "react";
import { FLOAT_PANEL_DRAG_IGNORE } from "../lib/floatPanelDrag";
import { floatPanelDefaults } from "../lib/floatPanelLayout";
import { useTranslation } from "../hooks/useTranslation";
import { usePanelDrag } from "../hooks/usePanelDrag";
import { FloatPanelDragHeader } from "./FloatPanelDragHeader";
import { useUiThemeStore } from "../store/uiThemeStore";
import { AppearancePanel } from "./AppearancePanel";
import { SettingsIcon } from "./SettingsIcon";

export function UiThemeFloatingPanel() {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const open = useUiThemeStore((s) => s.appearanceOpen);
  const position = useUiThemeStore((s) => s.appearancePosition);
  const setAppearancePosition = useUiThemeStore((s) => s.setAppearancePosition);
  const resetAppearancePosition = useUiThemeStore((s) => s.resetAppearancePosition);
  const setAppearancePanelOpen = useUiThemeStore((s) => s.setAppearancePanelOpen);

  const { positionStyle, onCaptionPointerDown } = usePanelDrag(
    panelRef,
    {
      position,
      setPosition: setAppearancePosition,
      resetPosition: resetAppearancePosition,
    },
    floatPanelDefaults.uiTheme(),
    { ignoreSelector: FLOAT_PANEL_DRAG_IGNORE },
  );

  if (!open) return null;

  return (
    <section
      ref={panelRef}
      className="ui-theme-float-panel canvas-float-panel"
      style={positionStyle}
      data-float-panel="uiTheme"
      aria-label={t("theme.title")}
    >
      <FloatPanelDragHeader
        className="ui-theme-panel-header"
        icon={<SettingsIcon active={open} className="settings-icon-panel" />}
        title={<h2 className="ui-theme-panel-title">{t("theme.title")}</h2>}
        onPointerDown={onCaptionPointerDown}
        actions={
          <button
            type="button"
            className="ui-theme-panel-close"
            onClick={() => setAppearancePanelOpen(false)}
            aria-label={t("common.close")}
            title={t("common.close")}
          >
            ×
          </button>
        }
      />
      <div className="ui-theme-panel-body">
        <AppearancePanel embedded />
      </div>
    </section>
  );
}
