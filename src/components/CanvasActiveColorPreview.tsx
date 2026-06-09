import { useRef } from "react";
import { FLOAT_PANEL_DRAG_IGNORE } from "../lib/floatPanelDrag";
import { floatPanelDefaults } from "../lib/floatPanelLayout";
import { useTranslation } from "../hooks/useTranslation";
import { usePanelDrag } from "../hooks/usePanelDrag";
import { FloatPanelDragHeader } from "./FloatPanelDragHeader";
import { isTransparent, rgbaToCss, rgbaToHex } from "../lib/color";
import { useEditorStore, type ColorSlot } from "../store/editorStore";
import type { Rgba } from "../types";

function formatColorLabel(c: Rgba, transparentLabel: string) {
  if (isTransparent(c)) return transparentLabel;
  const hex = rgbaToHex(c).toUpperCase();
  if (c.a < 255) return `${hex} · α${c.a}`;
  return hex;
}

function SlotButton({
  slot,
  color,
  active,
  onSelect,
  title,
  ariaLabel,
}: {
  slot: ColorSlot;
  color: Rgba;
  active: boolean;
  onSelect: () => void;
  title: string;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      className={`color-preview-slot-btn ${active ? "active" : ""} ${isTransparent(color) ? "transparent-color" : ""}`}
      onClick={onSelect}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={active}
    >
      <span className="color-preview-mini-swatch" style={{ background: rgbaToCss(color) }} />
    </button>
  );
}

export function CanvasActiveColorPreview() {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const position = useEditorStore((s) => s.colorPreviewPosition);
  const setColorPreviewPosition = useEditorStore((s) => s.setColorPreviewPosition);
  const resetColorPreviewPosition = useEditorStore((s) => s.resetColorPreviewPosition);

  const { positionStyle, onCaptionPointerDown } = usePanelDrag(
    panelRef,
    {
      position,
      setPosition: setColorPreviewPosition,
      resetPosition: resetColorPreviewPosition,
    },
    floatPanelDefaults.colorPreview(),
    { ignoreSelector: FLOAT_PANEL_DRAG_IGNORE },
  );

  const activeColorSlot = useEditorStore((s) => s.activeColorSlot);
  const setActiveColorSlot = useEditorStore((s) => s.setActiveColorSlot);
  const primary = useEditorStore((s) => s.project.primaryColor);
  const secondary = useEditorStore((s) => s.project.secondaryColor);
  const active = activeColorSlot === "primary" ? primary : secondary;

  return (
    <div
      ref={panelRef}
      className="canvas-color-preview canvas-float-panel"
      style={positionStyle}
      data-float-panel="colorPreview"
      aria-label={t("colorPreview.aria")}
    >
      <FloatPanelDragHeader
        className="color-preview-header"
        title={<span className="color-preview-title">{t("colorPreview.title")}</span>}
        onPointerDown={onCaptionPointerDown}
      />

      <div className="color-preview-viewport">
        <div
          className={`color-preview-swatch-stage ${isTransparent(active) ? "transparent-color" : ""}`}
        >
          <span
            className="color-preview-swatch-fill"
            style={{ background: rgbaToCss(active) }}
          />
        </div>
        <p className="color-preview-hex mono">
          {formatColorLabel(active, t("common.transparent"))}
        </p>
      </div>

      <div className="color-preview-slots" role="group" aria-label={t("colorPreview.switchGroup")}>
        <SlotButton
          slot="primary"
          color={primary}
          active={activeColorSlot === "primary"}
          onSelect={() => setActiveColorSlot("primary")}
          title={t("colorPreview.slotATitle")}
          ariaLabel={t("colorPreview.slotA")}
        />
        <SlotButton
          slot="secondary"
          color={secondary}
          active={activeColorSlot === "secondary"}
          onSelect={() => setActiveColorSlot("secondary")}
          title={t("colorPreview.slotBTitle")}
          ariaLabel={t("colorPreview.slotB")}
        />
      </div>
    </div>
  );
}
