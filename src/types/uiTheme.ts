export type BackdropFit = "contain" | "cover" | "tile" | "stretch";

export type UiThemePresetId = "dark" | "midnight" | "slate" | "light";

const DEFAULT_BACKDROP_IMAGE = new URL(
  "../../background/gdotcreater_bg01.png",
  import.meta.url,
).href;

export interface UiTheme {
  workspaceBg: string;
  panelBg: string;
  elevatedBg: string;
  borderColor: string;
  textColor: string;
  textMutedColor: string;
  accentColor: string;
  accentDimColor: string;
  /** 0–1 panel background opacity */
  panelOpacity: number;
  /** 0–1 overall chrome opacity (toolbar, panels, timeline, status) */
  uiOpacity: number;
  canvasBgColor: string;
  backdropImage: string | null;
  backdropOpacity: number;
  backdropFit: BackdropFit;
  showBackdrop: boolean;
}

export const DEFAULT_UI_THEME: UiTheme = {
  workspaceBg: "#0a0c10",
  panelBg: "#12161e",
  elevatedBg: "#1c222e",
  borderColor: "#2e3648",
  textColor: "#f0f3fa",
  textMutedColor: "#8b95a8",
  accentColor: "#7cfac0",
  accentDimColor: "#3dd9a0",
  panelOpacity: 0.94,
  uiOpacity: 1,
  canvasBgColor: "#141820",
  backdropImage: DEFAULT_BACKDROP_IMAGE,
  backdropOpacity: 0.55,
  backdropFit: "contain",
  showBackdrop: true,
};

export const UI_THEME_PRESETS: { id: UiThemePresetId; theme: UiTheme }[] = [
  {
    id: "dark",
    theme: { ...DEFAULT_UI_THEME },
  },
  {
    id: "midnight",
    theme: {
      ...DEFAULT_UI_THEME,
      workspaceBg: "#080b12",
      panelBg: "#101827",
      elevatedBg: "#1a2332",
      accentColor: "#818cf8",
      accentDimColor: "#6366f1",
    },
  },
  {
    id: "slate",
    theme: {
      ...DEFAULT_UI_THEME,
      workspaceBg: "#1c1917",
      panelBg: "#292524",
      elevatedBg: "#44403c",
      accentColor: "#fbbf24",
      accentDimColor: "#f59e0b",
      borderColor: "#57534e",
    },
  },
  {
    id: "light",
    theme: {
      ...DEFAULT_UI_THEME,
      workspaceBg: "#e8ecf4",
      panelBg: "#f4f6fa",
      elevatedBg: "#ffffff",
      borderColor: "#c5cdd9",
      textColor: "#1a1f2e",
      textMutedColor: "#5c6578",
      accentColor: "#059669",
      accentDimColor: "#047857",
      canvasBgColor: "#ffffff",
    },
  },
];
