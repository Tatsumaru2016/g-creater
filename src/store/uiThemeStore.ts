import { create } from "zustand";
import { persist } from "zustand/middleware";
import { applyUiThemeToDocument } from "../lib/uiColor";
import {
  DEFAULT_UI_THEME,
  UI_THEME_PRESETS,
  type BackdropFit,
  type UiTheme,
} from "../types/uiTheme";

function clamp01(n: number, min: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(1, Math.max(min, n));
}

function mergeTheme(partial: Partial<UiTheme> | undefined): UiTheme {
  const merged = { ...DEFAULT_UI_THEME, ...partial };
  return {
    ...merged,
    panelOpacity: clamp01(merged.panelOpacity, 0.35),
    uiOpacity: clamp01(merged.uiOpacity, 0.4),
    backdropOpacity: clamp01(merged.backdropOpacity, 0),
  };
}

interface UiThemeState {
  theme: UiTheme;
  appearanceOpen: boolean;
  appearancePosition: { x: number; y: number } | null;
  shortcutsHelpOpen: boolean;
  setShortcutsHelpOpen: (open: boolean) => void;
  toggleShortcutsHelp: () => void;
  setTheme: (partial: Partial<UiTheme>) => void;
  resetTheme: () => void;
  applyPreset: (presetId: string) => void;
  setBackdropImage: (dataUrl: string | null) => void;
  setBackdropFit: (fit: BackdropFit) => void;
  toggleAppearancePanel: () => void;
  setAppearancePanelOpen: (open: boolean) => void;
  setAppearancePosition: (pos: { x: number; y: number }) => void;
  resetAppearancePosition: () => void;
}

export const useUiThemeStore = create<UiThemeState>()(
  persist(
    (set) => ({
      theme: { ...DEFAULT_UI_THEME },
      appearanceOpen: false,
      appearancePosition: null,
      shortcutsHelpOpen: false,
      setShortcutsHelpOpen: (shortcutsHelpOpen) => set({ shortcutsHelpOpen }),
      toggleShortcutsHelp: () =>
        set((s) => ({ shortcutsHelpOpen: !s.shortcutsHelpOpen })),

      setTheme: (partial) => set((s) => ({ theme: { ...s.theme, ...partial } })),

      resetTheme: () => set({ theme: { ...DEFAULT_UI_THEME } }),

      applyPreset: (presetId) => {
        const preset = UI_THEME_PRESETS.find((p) => p.id === presetId);
        if (preset) {
          set((s) => ({
            theme: {
              ...preset.theme,
              backdropImage: s.theme.backdropImage,
              backdropOpacity: s.theme.backdropOpacity,
              backdropFit: s.theme.backdropFit,
              showBackdrop: s.theme.showBackdrop,
            },
          }));
        }
      },

      setBackdropImage: (backdropImage) =>
        set((s) => ({
          theme: {
            ...s.theme,
            backdropImage,
            showBackdrop: backdropImage !== null,
          },
        })),

      setBackdropFit: (backdropFit) =>
        set((s) => ({ theme: { ...s.theme, backdropFit } })),

      toggleAppearancePanel: () =>
        set((s) => ({ appearanceOpen: !s.appearanceOpen })),

      setAppearancePanelOpen: (appearanceOpen) => set({ appearanceOpen }),

      setAppearancePosition: (appearancePosition) => set({ appearancePosition }),

      resetAppearancePosition: () => set({ appearancePosition: null }),
    }),
    {
      name: "dotcreater-ui-theme",
      partialize: (state) => ({ theme: state.theme }),
      merge: (persisted, current) => ({
        ...current,
        theme: mergeTheme((persisted as { theme?: Partial<UiTheme> } | undefined)?.theme),
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) applyUiThemeToDocument(state.theme);
      },
    },
  ),
);

applyUiThemeToDocument(useUiThemeStore.getState().theme);
