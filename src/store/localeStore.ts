import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LocalePreference } from "../i18n/types";

interface LocaleState {
  preference: LocalePreference;
  setPreference: (preference: LocalePreference) => void;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      preference: "auto",
      setPreference: (preference) => set({ preference }),
    }),
    { name: "dotcreater-locale-v1" },
  ),
);
