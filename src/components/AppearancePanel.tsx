import { useRef } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { readImageFile } from "../lib/uiColor";
import { notifyError, notifyInfo } from "../lib/notify";
import { useUiThemeStore } from "../store/uiThemeStore";
import {
  UI_THEME_PRESETS,
  type BackdropFit,
  type UiTheme,
  type UiThemePresetId,
} from "../types/uiTheme";
import { LanguageField } from "./LanguageField";
import { featureEnabled } from "../lib/featureGate";
import { CollabPanel } from "./CollabPanel";
import { DrawingPrefsPanel } from "./DrawingPrefsPanel";

type ColorKey = keyof Pick<
  UiTheme,
  | "workspaceBg"
  | "panelBg"
  | "elevatedBg"
  | "borderColor"
  | "textColor"
  | "textMutedColor"
  | "accentColor"
  | "accentDimColor"
  | "canvasBgColor"
>;

const COLOR_FIELD_KEYS: ColorKey[] = [
  "workspaceBg",
  "panelBg",
  "elevatedBg",
  "borderColor",
  "textColor",
  "textMutedColor",
  "accentColor",
  "accentDimColor",
  "canvasBgColor",
];

export function AppearancePanel({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation();
  const theme = useUiThemeStore((s) => s.theme);
  const setTheme = useUiThemeStore((s) => s.setTheme);
  const resetTheme = useUiThemeStore((s) => s.resetTheme);
  const applyPreset = useUiThemeStore((s) => s.applyPreset);
  const setBackdropImage = useUiThemeStore((s) => s.setBackdropImage);
  const setBackdropFit = useUiThemeStore((s) => s.setBackdropFit);
  const fileRef = useRef<HTMLInputElement>(null);

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notifyInfo(t("errors.pickImageFile"));
      return;
    }
    try {
      const dataUrl = await readImageFile(file);
      setBackdropImage(dataUrl);
    } catch (err) {
      notifyError(err);
    }
    e.target.value = "";
  };

  return (
    <section className={`panel appearance-panel ${embedded ? "appearance-panel-embedded" : ""}`}>
      {!embedded && (
        <header className="panel-header compact">
          <h2>{t("theme.title")}</h2>
          <button
            type="button"
            className="text-btn"
            onClick={resetTheme}
            title={t("common.resetToDefault")}
          >
            {t("common.reset")}
          </button>
        </header>
      )}

      {embedded && (
        <div className="appearance-panel-toolbar">
          <button
            type="button"
            className="text-btn"
            onClick={resetTheme}
            title={t("common.resetToDefault")}
          >
            {t("common.reset")}
          </button>
        </div>
      )}

      <LanguageField />

      <label className="theme-field">
        <span>{t("theme.preset")}</span>
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) applyPreset(e.target.value);
            e.target.value = "";
          }}
        >
          <option value="">{t("common.select")}</option>
          {UI_THEME_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {t(`theme.presetNames.${p.id}` as `theme.presetNames.${UiThemePresetId}`)}
            </option>
          ))}
        </select>
      </label>

      <div className="theme-colors">
        {COLOR_FIELD_KEYS.map((key) => (
          <label key={key} className="theme-color-row">
            <span>{t(`theme.colors.${key}`)}</span>
            <input
              type="color"
              value={theme[key]}
              onChange={(e) => setTheme({ [key]: e.target.value })}
            />
            <input
              type="text"
              className="hex-mini"
              value={theme[key]}
              onChange={(e) => {
                if (/^#[0-9a-f]{6}$/i.test(e.target.value)) {
                  setTheme({ [key]: e.target.value });
                }
              }}
            />
          </label>
        ))}
      </div>

      <label className="theme-field">
        <span>{t("theme.panelOpacity")}</span>
        <input
          type="range"
          min={0.2}
          max={1}
          step={0.02}
          value={theme.panelOpacity}
          onChange={(e) => setTheme({ panelOpacity: +e.target.value })}
        />
        <span className="theme-value">{Math.round(theme.panelOpacity * 100)}%</span>
      </label>

      <label className="theme-field">
        <span>{t("theme.uiOpacity")}</span>
        <input
          type="range"
          min={0.3}
          max={1}
          step={0.02}
          value={theme.uiOpacity}
          onChange={(e) => setTheme({ uiOpacity: +e.target.value })}
        />
        <span className="theme-value">{Math.round(theme.uiOpacity * 100)}%</span>
      </label>

      <div className="theme-divider" />

      <h3 className="palette-subtitle">{t("theme.backdropSection")}</h3>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={onPickImage}
      />

      <div className="backdrop-actions">
        <button type="button" className="action-btn-block" onClick={() => fileRef.current?.click()}>
          {t("theme.pickImage")}
        </button>
        {theme.backdropImage && (
          <button
            type="button"
            className="action-btn-block muted"
            onClick={() => setBackdropImage(null)}
          >
            {t("theme.removeImage")}
          </button>
        )}
      </div>

      {theme.backdropImage && (
        <div
          className="backdrop-preview"
          style={{ backgroundImage: `url(${theme.backdropImage})` }}
        />
      )}

      <label className="theme-field">
        <span>{t("theme.backdropOpacity")}</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={theme.backdropOpacity}
          onChange={(e) => setTheme({ backdropOpacity: +e.target.value })}
          disabled={!theme.backdropImage}
        />
        <span className="theme-value">
          {Math.round(theme.backdropOpacity * 100)}%
        </span>
      </label>

      <label className="theme-field">
        <span>{t("theme.show")}</span>
        <input
          type="checkbox"
          checked={theme.showBackdrop}
          onChange={(e) => setTheme({ showBackdrop: e.target.checked })}
          disabled={!theme.backdropImage}
        />
      </label>

      <label className="theme-field">
        <span>{t("theme.fit")}</span>
        <select
          value={theme.backdropFit}
          onChange={(e) => setBackdropFit(e.target.value as BackdropFit)}
          disabled={!theme.backdropImage}
        >
          <option value="contain">{t("theme.fitContain")}</option>
          <option value="cover">{t("theme.fitCover")}</option>
          <option value="stretch">{t("theme.fitStretch")}</option>
          <option value="tile">{t("theme.fitTile")}</option>
        </select>
      </label>

      <p className="panel-hint">{t("theme.hint")}</p>

      {featureEnabled("penPressure") && <DrawingPrefsPanel />}
      {featureEnabled("collab") && <CollabPanel />}
    </section>
  );
}
