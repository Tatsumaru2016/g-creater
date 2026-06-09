import {
  cloneRgba,
  isTransparent,
  mergeRgbKeepAlpha,
  rgbaToCss,
  rgbaToHex,
  parseRgbaString,
  type Rgba,
} from "../lib/color";
import type { CSSProperties } from "react";
import {
  alphaSliderStyle,
  hsvHueGradient,
  hsvSaturationGradient,
  hsvValueGradient,
  rgbChannelGradient,
} from "../lib/colorPickerGradients";
import { PALETTE_GRID_COLUMNS } from "../lib/paintNetPalette";
import { hsvToRgb, rgbaToHsv } from "../lib/hsvColor";
import { pickColorSlotFromPointer } from "../lib/drawColor";
import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore, type ColorSlot } from "../store/editorStore";
import { ColorWheel } from "./ColorWheel";
import { IconEyedropper } from "./icons";

function ColorWellStack({
  primary,
  secondary,
  activeSlot,
  onSelectPrimary,
  onSelectSecondary,
  onSwap,
  onResetDefaults,
}: {
  primary: Rgba;
  secondary: Rgba;
  activeSlot: ColorSlot;
  onSelectPrimary: () => void;
  onSelectSecondary: () => void;
  onSwap: () => void;
  onResetDefaults: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="color-picker-wells">
      <button
        type="button"
        className={`color-picker-well back ${activeSlot === "secondary" ? "active" : ""} ${isTransparent(secondary) ? "transparent-color" : ""}`}
        style={{ background: rgbaToCss(secondary) }}
        onClick={onSelectSecondary}
        title={t("palette.slotB")}
        aria-pressed={activeSlot === "secondary"}
      />
      <button
        type="button"
        className={`color-picker-well front ${activeSlot === "primary" ? "active" : ""} ${isTransparent(primary) ? "transparent-color" : ""}`}
        style={{ background: rgbaToCss(primary) }}
        onClick={onSelectPrimary}
        title={t("palette.slotA")}
        aria-pressed={activeSlot === "primary"}
      />
      <button
        type="button"
        className="color-picker-reset"
        onClick={onResetDefaults}
        title={t("palette.resetDefaults")}
        aria-label={t("palette.resetDefaults")}
      >
        ↺
      </button>
      <button
        type="button"
        className="color-picker-swap"
        onClick={onSwap}
        title={t("palette.swap")}
        aria-label={t("palette.swap")}
      >
        ⇄
      </button>
    </div>
  );
}

function ChannelSlider({
  label,
  value,
  sliderStyle,
  max = 255,
  onChange,
}: {
  label: string;
  value: number;
  sliderStyle: CSSProperties;
  max?: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="color-channel-row">
      <span className="color-channel-label">{label}</span>
      <input
        type="range"
        className="color-channel-slider"
        min={0}
        max={max}
        value={value}
        style={sliderStyle}
        onChange={(e) => onChange(+e.target.value)}
      />
      <input
        type="number"
        className="color-channel-num"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}

function PaletteToolbar({
  sampleArmed,
  canRemove,
  onAdd,
  onRemove,
  onSampleToggle,
}: {
  sampleArmed: boolean;
  canRemove: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onSampleToggle: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="color-picker-palette-tools" role="toolbar" aria-label={t("palette.toolbar")}>
      <button
        type="button"
        className="color-picker-tool-btn"
        title={t("palette.addColor")}
        aria-label={t("palette.addColor")}
        onClick={onAdd}
      >
        +
      </button>
      <button
        type="button"
        className="color-picker-tool-btn"
        title={t("palette.removeColor")}
        aria-label={t("palette.removeColor")}
        disabled={!canRemove}
        onClick={onRemove}
      >
        −
      </button>
      <button
        type="button"
        className={`color-picker-tool-btn color-picker-tool-btn--sample ${sampleArmed ? "active" : ""}`}
        title={t("palette.sampleFromCanvas")}
        aria-label={t("palette.sampleFromCanvas")}
        aria-pressed={sampleArmed}
        onClick={onSampleToggle}
      >
        <IconEyedropper width={16} height={16} strokeWidth={1.8} />
      </button>
    </div>
  );
}

function PaletteSwatches({
  palette,
  activeColorIndex,
  activeColorSlot,
  sampleArmed,
  onPick,
  onRemoveActive,
  onRemoveAt,
  onAdd,
  onSampleToggle,
}: {
  palette: Rgba[];
  activeColorIndex: number;
  activeColorSlot: ColorSlot;
  sampleArmed: boolean;
  onPick: (index: number, slot: ColorSlot) => void;
  onRemoveActive: () => void;
  onRemoveAt: (index: number) => void;
  onAdd: () => void;
  onSampleToggle: () => void;
}) {
  const { t } = useTranslation();
  const canRemove = palette.length > 1;

  return (
    <div className="color-picker-palette-bar">
      <PaletteToolbar
        sampleArmed={sampleArmed}
        canRemove={canRemove}
        onAdd={onAdd}
        onRemove={onRemoveActive}
        onSampleToggle={onSampleToggle}
      />
      <div
        className="color-picker-swatches"
        role="list"
        style={{ gridTemplateColumns: `repeat(${PALETTE_GRID_COLUMNS}, minmax(0, 1fr))` }}
      >
        {palette.map((c, i) => (
          <button
            key={i}
            type="button"
            role="listitem"
            className={`color-picker-swatch ${i === activeColorIndex && activeColorSlot === "primary" ? "active" : ""} ${isTransparent(c) ? "transparent-color" : ""}`}
            style={{ background: rgbaToCss(c) }}
            title={
              isTransparent(c)
                ? t("palette.slotTransparent", { n: i + 1 })
                : t("palette.slotHint", { n: i + 1 })
            }
            onPointerDown={(e) => {
              if (e.button === 1) return;
              e.preventDefault();
              onPick(i, pickColorSlotFromPointer(e));
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              if (canRemove) onRemoveAt(i);
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function ColorPickerPanel({
  compact = false,
  onToggleCompact,
}: {
  compact?: boolean;
  onToggleCompact?: () => void;
}) {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const activeColorSlot = useEditorStore((s) => s.activeColorSlot);
  const palette = project.palette;
  const activeColorIndex = project.activeColorIndex;
  const primaryColor = project.primaryColor;
  const secondaryColor = project.secondaryColor;
  const colorSampleArmed = useEditorStore((s) => s.colorSampleArmed);

  const setActiveColorSlot = useEditorStore((s) => s.setActiveColorSlot);
  const assignColor = useEditorStore((s) => s.assignColor);
  const setColorChannel = useEditorStore((s) => s.setColorChannel);
  const setTransparent = useEditorStore((s) => s.setTransparent);
  const swapColors = useEditorStore((s) => s.swapColors);
  const resetColorDefaults = useEditorStore((s) => s.resetColorDefaults);
  const setColorSampleArmed = useEditorStore((s) => s.setColorSampleArmed);
  const setPaletteIndex = useEditorStore((s) => s.setPaletteIndex);
  const addPaletteColor = useEditorStore((s) => s.addPaletteColor);
  const removePaletteColor = useEditorStore((s) => s.removePaletteColor);

  const activeColor =
    activeColorSlot === "primary" ? primaryColor : secondaryColor;
  const hsv = rgbaToHsv(activeColor);
  const hexDisplay = rgbaToHex(activeColor).slice(1).toUpperCase();

  const pickPaletteColor = (index: number, slot: ColorSlot) => {
    const c = cloneRgba(palette[index]);
    if (slot === "primary") setPaletteIndex(index);
    else {
      assignColor(c, "secondary");
      setActiveColorSlot("secondary");
    }
  };

  const setRgb = (partial: Partial<Pick<Rgba, "r" | "g" | "b">>) => {
    assignColor(
      mergeRgbKeepAlpha({ ...activeColor, ...partial }, activeColor.a),
      activeColorSlot,
    );
  };

  const setHsv = (partial: Partial<{ h: number; s: number; v: number }>) => {
    const next = {
      h: partial.h ?? hsv.h,
      s: partial.s ?? hsv.s,
      v: partial.v ?? hsv.v,
    };
    setRgb(hsvToRgb(next.h, next.s, next.v));
  };

  const addCurrentColor = () => {
    addPaletteColor(cloneRgba(activeColor));
  };

  const removeActiveSwatch = () => {
    if (palette.length <= 1) return;
    removePaletteColor(activeColorIndex);
  };

  const wellStack = (
    <ColorWellStack
      primary={primaryColor}
      secondary={secondaryColor}
      activeSlot={activeColorSlot}
      onSelectPrimary={() => setActiveColorSlot("primary")}
      onSelectSecondary={() => setActiveColorSlot("secondary")}
      onSwap={swapColors}
      onResetDefaults={resetColorDefaults}
    />
  );

  const swatches = (
    <PaletteSwatches
      palette={palette}
      activeColorIndex={activeColorIndex}
      activeColorSlot={activeColorSlot}
      sampleArmed={colorSampleArmed}
      onPick={pickPaletteColor}
      onRemoveActive={removeActiveSwatch}
      onRemoveAt={removePaletteColor}
      onAdd={addCurrentColor}
      onSampleToggle={() => setColorSampleArmed(!colorSampleArmed)}
    />
  );

  if (compact) {
    return (
      <div className="color-picker-compact">
        <div className="color-picker-paint-top">
          {wellStack}
          {onToggleCompact && (
            <button type="button" className="color-picker-shrink" onClick={onToggleCompact}>
              {t("palette.expand")}
            </button>
          )}
        </div>
        <ColorWheel color={activeColor} onChange={(rgb) => setRgb(rgb)} />
        {swatches}
      </div>
    );
  }

  return (
    <div className="color-picker-paint">
      <div className="color-picker-paint-top">
        {wellStack}
        {onToggleCompact && (
          <button type="button" className="color-picker-shrink" onClick={onToggleCompact}>
            {t("palette.shrink")}
          </button>
        )}
      </div>

      <div className="color-picker-paint-main">
        <div className="color-picker-paint-visual">
          <ColorWheel color={activeColor} onChange={(rgb) => setRgb(rgb)} />
        </div>

        <div className="color-picker-paint-controls">
          <fieldset className="color-picker-fieldset">
            <legend>RGB</legend>
            <ChannelSlider
              label="R"
              value={activeColor.r}
              sliderStyle={{ background: rgbChannelGradient("r", activeColor) }}
              onChange={(r) => setRgb({ r })}
            />
            <ChannelSlider
              label="G"
              value={activeColor.g}
              sliderStyle={{ background: rgbChannelGradient("g", activeColor) }}
              onChange={(g) => setRgb({ g })}
            />
            <ChannelSlider
              label="B"
              value={activeColor.b}
              sliderStyle={{ background: rgbChannelGradient("b", activeColor) }}
              onChange={(b) => setRgb({ b })}
            />
            <label className="color-hex-row">
              <span>{t("palette.hex")}</span>
              <input
                type="text"
                className="color-hex-input"
                value={hexDisplay}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => {
                  const rgb = parseRgbaString(e.target.value);
                  if (rgb) setRgb(rgb);
                }}
              />
            </label>
          </fieldset>

          <fieldset className="color-picker-fieldset">
            <legend>HSV</legend>
            <ChannelSlider
              label="H"
              value={Math.round(hsv.h)}
              max={360}
              sliderStyle={{ background: hsvHueGradient() }}
              onChange={(h) => setHsv({ h })}
            />
            <ChannelSlider
              label="S"
              value={Math.round(hsv.s)}
              max={100}
              sliderStyle={{ background: hsvSaturationGradient(hsv.h, hsv.v) }}
              onChange={(s) => setHsv({ s })}
            />
            <ChannelSlider
              label="V"
              value={Math.round(hsv.v)}
              max={100}
              sliderStyle={{ background: hsvValueGradient(hsv.h, hsv.s) }}
              onChange={(v) => setHsv({ v })}
            />
          </fieldset>

          <fieldset className="color-picker-fieldset color-picker-fieldset-alpha">
            <legend>{t("palette.alphaSection")}</legend>
            <ChannelSlider
              label="A"
              value={activeColor.a}
              sliderStyle={alphaSliderStyle(activeColor)}
              onChange={(a) => setColorChannel("a", a)}
            />
            <button
              type="button"
              className="color-picker-transparent-link"
              onClick={setTransparent}
            >
              {t("palette.makeTransparent")}
            </button>
          </fieldset>
        </div>
      </div>

      <div className="color-picker-paint-palette">{swatches}</div>
    </div>
  );
}
