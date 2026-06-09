import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AiCorrectionState {
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  toggleEnabled: () => void;
}

export const useAiCorrectionStore = create<AiCorrectionState>()(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
      toggleEnabled: () => set((s) => ({ enabled: !s.enabled })),
    }),
    { name: "dotcreater-ai-correction-v1" },
  ),
);
