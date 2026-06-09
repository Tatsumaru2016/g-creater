import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AiImageSize } from "../lib/aiGenerate";

interface AiGenerateState {
  apiKey: string;
  lastPrompt: string;
  imageSize: AiImageSize;
  setApiKey: (key: string) => void;
  setLastPrompt: (p: string) => void;
  setImageSize: (s: AiImageSize) => void;
}

export const useAiGenerateStore = create<AiGenerateState>()(
  persist(
    (set) => ({
      apiKey: "",
      lastPrompt: "",
      imageSize: "256x256",
      setApiKey: (apiKey) => set({ apiKey }),
      setLastPrompt: (lastPrompt) => set({ lastPrompt }),
      setImageSize: (imageSize) => set({ imageSize }),
    }),
    { name: "gcreater-ai-generate-v1" },
  ),
);
