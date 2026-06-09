import { create } from "zustand";
import { persist } from "zustand/middleware";

export type PenPressureMode = "opacity" | "size";

interface DrawingPrefsState {
  penPressureEnabled: boolean;
  penPressureMode: PenPressureMode;
  tabletCoalescedEvents: boolean;
  setPenPressureEnabled: (on: boolean) => void;
  setPenPressureMode: (mode: PenPressureMode) => void;
  setTabletCoalescedEvents: (on: boolean) => void;
}

export const useDrawingPrefsStore = create<DrawingPrefsState>()(
  persist(
    (set) => ({
      penPressureEnabled: true,
      penPressureMode: "opacity",
      tabletCoalescedEvents: true,
      setPenPressureEnabled: (penPressureEnabled) => set({ penPressureEnabled }),
      setPenPressureMode: (penPressureMode) => set({ penPressureMode }),
      setTabletCoalescedEvents: (tabletCoalescedEvents) =>
        set({ tabletCoalescedEvents }),
    }),
    { name: "gcreater-drawing-prefs-v1" },
  ),
);
