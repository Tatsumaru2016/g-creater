import { useRef, useState, type CSSProperties } from "react";
import { FLOAT_PANEL_DRAG_IGNORE } from "../lib/floatPanelDrag";
import { floatPanelDefaults } from "../lib/floatPanelLayout";
import {
  PALETTE_PANEL_SIZE_DEFAULT,
  PALETTE_PANEL_SIZE_MAX_RATIO,
  PALETTE_PANEL_SIZE_MIN,
} from "../lib/floatPanelSize";
import { useTranslation } from "../hooks/useTranslation";
import { usePanelDrag } from "../hooks/usePanelDrag";
import { usePanelResize } from "../hooks/usePanelResize";
import { FloatPanelDragHeader } from "./FloatPanelDragHeader";
import { FloatPanelResizeHandle } from "./FloatPanelResizeHandle";
import { ColorPickerPanel } from "./ColorPickerPanel";
import { ToolIcon } from "./icons";
import { useEditorStore } from "../store/editorStore";

export function ColorPaletteFloatingPanel() {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const tool = useEditorStore((s) => s.tool);
  const toolBeforeColor = useEditorStore((s) => s.toolBeforeColor);
  const setTool = useEditorStore((s) => s.setTool);
  const position = useEditorStore((s) => s.palettePanelPosition);
  const setPalettePanelPosition = useEditorStore((s) => s.setPalettePanelPosition);
  const resetPalettePanelPosition = useEditorStore((s) => s.resetPalettePanelPosition);
  const size = useEditorStore((s) => s.palettePanelSize);
  const setPalettePanelSize = useEditorStore((s) => s.setPalettePanelSize);
  const resetPalettePanelSize = useEditorStore((s) => s.resetPalettePanelSize);

  const resetPanelLayout = () => {
    resetPalettePanelPosition();
    resetPalettePanelSize();
  };

  const { positionStyle, onCaptionPointerDown } = usePanelDrag(
    panelRef,
    {
      position,
      setPosition: setPalettePanelPosition,
      resetPosition: resetPanelLayout,
    },
    floatPanelDefaults.palette(),
    { ignoreSelector: FLOAT_PANEL_DRAG_IGNORE },
  );

  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const resizeLimits = {
    minWidth: PALETTE_PANEL_SIZE_MIN.width,
    minHeight: PALETTE_PANEL_SIZE_MIN.height,
    maxWidth: Math.floor(vw * PALETTE_PANEL_SIZE_MAX_RATIO.width),
    maxHeight: Math.floor(vh * PALETTE_PANEL_SIZE_MAX_RATIO.height),
  };

  const { sizeStyle, onResizePointerDown } = usePanelResize(
    panelRef,
    {
      size,
      setSize: setPalettePanelSize,
      setPosition: setPalettePanelPosition,
      position,
    },
    resizeLimits,
  );

  if (tool !== "color") return null;

  const close = () => setTool(toolBeforeColor);

  const panelStyle: CSSProperties = {
    ...positionStyle,
    right: "auto",
    bottom: "auto",
    ...(compact
      ? {}
      : size
        ? sizeStyle
        : {
            width: Math.min(
              PALETTE_PANEL_SIZE_DEFAULT.width,
              resizeLimits.maxWidth,
            ),
            height: Math.min(
              PALETTE_PANEL_SIZE_DEFAULT.height,
              resizeLimits.maxHeight,
            ),
          }),
  };

  return (
    <section
      ref={panelRef}
      className={`palette-float-panel canvas-float-panel ${compact ? "palette-float-panel-compact" : "palette-float-panel-resizable"}`}
      style={panelStyle}
      data-float-panel="palette"
      aria-label={t("palette.colorPickerTitle")}
    >
      <FloatPanelDragHeader
        className="palette-panel-header"
        icon={<ToolIcon id="color" />}
        title={<h2 className="palette-panel-title">{t("palette.title")}</h2>}
        onPointerDown={onCaptionPointerDown}
        actions={
          <button
            type="button"
            className="palette-panel-close"
            onClick={close}
            aria-label={t("common.close")}
            title={t("common.close")}
          >
            ×
          </button>
        }
      />
      <div className="palette-panel-body">
        <ColorPickerPanel
          compact={compact}
          onToggleCompact={() => setCompact((c) => !c)}
        />
      </div>
      {!compact && <FloatPanelResizeHandle onPointerDown={onResizePointerDown} />}
    </section>
  );
}
