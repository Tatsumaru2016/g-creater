import { useRef } from "react";
import {
  cloneRgba,
  isTransparent,
  rgbaToCss,
  rgbaToHex,
  rgbaToHexRgb,
  parseRgbaString,
  type Rgba,
} from "../lib/color";
import { pickColorSlotFromPointer } from "../lib/drawColor";
import { paletteToGpl } from "../lib/gplPalette";
import { downloadTextFile } from "../lib/pngFileSave";
import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore, type ColorSlot } from "../store/editorStore";

function ColorWell({
  color,
  active,
  onSelect,
  title,
}: {
  color: Rgba;
  active: boolean;
  onSelect: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      className={`color-well ${active ? "active" : ""} ${isTransparent(color) ? "transparent-color" : ""}`}
      onClick={onSelect}
      title={title}
      aria-label={title}
    >
      <span className="color-well-fill" style={{ background: rgbaToCss(color) }} />
    </button>
  );
}

export function PalettePanel({
  colorPickerMode = false,
  embedded = false,
}: {
  colorPickerMode?: boolean;
  /** フローティング枠内（ヘッダーは外側パネルが担当） */
  embedded?: boolean;
}) {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const activeColorSlot = useEditorStore((s) => s.activeColorSlot);
  const palette = project.palette;
  const activeColorIndex = project.activeColorIndex;
  const primaryColor = project.primaryColor;
  const secondaryColor = project.secondaryColor;
  const colorMode = project.colorMode;

  const setActiveColorSlot = useEditorStore((s) => s.setActiveColorSlot);
  const assignColor = useEditorStore((s) => s.assignColor);
  const setColorChannel = useEditorStore((s) => s.setColorChannel);
  const setTransparent = useEditorStore((s) => s.setTransparent);
  const swapColors = useEditorStore((s) => s.swapColors);
  const setPaletteIndex = useEditorStore((s) => s.setPaletteIndex);
  const pickPaletteColor = (index: number, slot: ColorSlot) => {
    const c = cloneRgba(palette[index]);
    if (slot === "primary") {
      setPaletteIndex(index);
    } else {
      assignColor(c, "secondary");
      setActiveColorSlot("secondary");
    }
  };
  const addPaletteColor = useEditorStore((s) => s.addPaletteColor);
  const removePaletteColor = useEditorStore((s) => s.removePaletteColor);
  const setColorMode = useEditorStore((s) => s.setColorMode);
  const importPaletteFromGpl = useEditorStore((s) => s.importPaletteFromGpl);
  const gplInputRef = useRef<HTMLInputElement>(null);

  const activeColor =
    activeColorSlot === "primary" ? primaryColor : secondaryColor;

  const handleHex = (value: string) => {
    const rgb = parseRgbaString(value);
    if (rgb) assignColor({ ...rgb, a: activeColor.a }, activeColorSlot);
  };

  const handlePicker = (hex: string) => {
    const rgb = parseRgbaString(hex);
    if (rgb) assignColor({ ...rgb, a: activeColor.a }, activeColorSlot);
  };

  const alphaPresets = [255, 192, 128, 64, 0];

  return (
    <section
      className={`panel palette-panel ${embedded ? "palette-panel-embedded" : "embedded"}`}
    >
      {!embedded && (
        <header className="panel-header compact">
          <h2>
            {colorPickerMode ? t("palette.colorPickerTitle") : t("palette.title")}
          </h2>
          <select
            value={colorMode}
            onChange={(e) =>
              setColorMode(e.target.value as "rgba" | "indexed")
            }
            title={t("palette.colorMode")}
          >
            <option value="rgba">RGBA</option>
            <option value="indexed">Indexed</option>
          </select>
        </header>
      )}

      {colorMode === "indexed" && (
        <p className="palette-indexed-note">{t("palette.indexedHint")}</p>
      )}

      <div className="dual-colors">
        <ColorWell
          color={primaryColor}
          title={t("palette.slotA")}
          active={activeColorSlot === "primary"}
          onSelect={() => setActiveColorSlot("primary")}
        />
        <button
          type="button"
          className="swap-colors-btn"
          onClick={swapColors}
          title={t("palette.swap")}
        >
          ⇄
        </button>
        <ColorWell
          color={secondaryColor}
          title={t("palette.slotB")}
          active={activeColorSlot === "secondary"}
          onSelect={() => setActiveColorSlot("secondary")}
        />
      </div>

      <div
        className={`active-color-editor ${isTransparent(activeColor) ? "transparent-color" : ""}`}
      >
        <div className="color-preview-row">
          <div
            className="color-preview large"
            style={{ background: rgbaToCss(activeColor) }}
          />
          <label className="color-picker-label">
            <span>{t("palette.pickerSection")}</span>
            <input
              type="color"
              value={rgbaToHexRgb(activeColor)}
              onChange={(e) => handlePicker(e.target.value)}
            />
          </label>
        </div>

        <div className="channel-grid">
          {(["r", "g", "b", "a"] as const).map((ch) => (
            <label key={ch} className="channel-field">
              <span>{ch.toUpperCase()}</span>
              <input
                type="range"
                min={0}
                max={255}
                value={activeColor[ch]}
                onChange={(e) => setColorChannel(ch, +e.target.value)}
              />
              <input
                type="number"
                min={0}
                max={255}
                value={activeColor[ch]}
                onChange={(e) => setColorChannel(ch, +e.target.value)}
              />
            </label>
          ))}
        </div>

        <label className="hex-field">
          <span>Hex</span>
          <input
            type="text"
            value={rgbaToHex(activeColor)}
            onChange={(e) => handleHex(e.target.value)}
          />
        </label>

        <div className="alpha-presets">
          <span>{t("common.opacity")}</span>
          <div className="alpha-preset-btns">
            {alphaPresets.map((a) => (
              <button
                key={a}
                type="button"
                className={`alpha-preset ${activeColor.a === a ? "active" : ""}`}
                onClick={() => setColorChannel("a", a)}
                title={`Alpha ${a}`}
              >
                {a === 0
                  ? t("common.transparent")
                  : a === 255
                    ? t("palette.alpha100")
                    : `${Math.round((a / 255) * 100)}%`}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="transparent-btn"
            onClick={setTransparent}
            title={t("palette.fullTransparent")}
          >
            {t("palette.makeTransparent")}
          </button>
        </div>
      </div>

      <h3 className="palette-subtitle">{t("palette.paletteSection")}</h3>
      <div className="palette-toolbar">
        <button
          type="button"
          className="chip-btn"
          title={t("palette.importGplHint")}
          onClick={() => gplInputRef.current?.click()}
        >
          {t("palette.importGpl")}
        </button>
        <button
          type="button"
          className="chip-btn"
          title={t("palette.exportGplHint")}
          onClick={() =>
            downloadTextFile(paletteToGpl(palette), "palette.gpl")
          }
        >
          {t("palette.exportGpl")}
        </button>
        <input
          ref={gplInputRef}
          type="file"
          accept=".gpl,text/plain"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void importPaletteFromGpl(file);
          }}
        />
      </div>
      <div className="palette-grid">
        {palette.map((c, i) => (
          <button
            key={i}
            type="button"
            className={`swatch ${i === activeColorIndex && activeColorSlot === "primary" ? "active" : ""} ${isTransparent(c) ? "transparent-color" : ""}`}
            style={{ background: rgbaToCss(c) }}
            title={
              isTransparent(c)
                ? t("palette.slotTransparent", { n: i + 1 })
                : t("palette.slotHint", { n: i + 1 })
            }
            onPointerDown={(e) => {
              if (e.button === 1) return;
              e.preventDefault();
              const slot = pickColorSlotFromPointer(e);
              pickPaletteColor(i, slot);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              if (palette.length > 1) removePaletteColor(i);
            }}
          />
        ))}
        <button
          type="button"
          className="swatch add"
          title={t("palette.addColor")}
          onClick={() => addPaletteColor()}
        >
          +
        </button>
      </div>

      <p className="panel-hint">
        {colorPickerMode
          ? t("palette.hintPicker")
          : t("palette.hintEdit", {
              slot:
                activeColorSlot === "primary"
                  ? t("palette.editingSlotA")
                  : t("palette.editingSlotB"),
              transparent: isTransparent(activeColor)
                ? t("palette.editingTransparent")
                : "",
            })}
      </p>
    </section>
  );
}
