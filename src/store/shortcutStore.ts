import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ToolId } from "../types";
import {
  DEFAULT_ACTION_KEYS,
  DEFAULT_TOOL_KEYS,
  mergeActionKeys,
  mergeToolKeys,
  buildKeyToToolMap,
  findDuplicateToolKeys,
  normalizeShortcutKey,
  type ActionShortcutId,
  type ToolShortcutId,
} from "../lib/shortcutBindings";

interface ShortcutState {
  toolKeyOverrides: Partial<Record<ToolShortcutId, string>>;
  actionKeyOverrides: Partial<Record<ActionShortcutId, string>>;
  setToolKey: (id: ToolShortcutId, key: string) => boolean;
  setActionKey: (id: ActionShortcutId, key: string) => boolean;
  resetToolKeys: () => void;
  resetActionKeys: () => void;
  resolvedToolKeys: () => Record<ToolShortcutId, string>;
  resolvedActionKeys: () => Record<ActionShortcutId, string>;
  keyToToolMap: () => Record<string, ToolId>;
  hasDuplicateKeys: () => boolean;
}

export const useShortcutStore = create<ShortcutState>()(
  persist(
    (set, get) => ({
      toolKeyOverrides: {},
      actionKeyOverrides: {},

      resolvedToolKeys: () => mergeToolKeys(get().toolKeyOverrides),

      resolvedActionKeys: () => mergeActionKeys(get().actionKeyOverrides),

      keyToToolMap: () => buildKeyToToolMap(get().resolvedToolKeys()),

      hasDuplicateKeys: () => {
        const keys = { ...get().resolvedToolKeys(), ...get().resolvedActionKeys() };
        const vals = Object.values(keys);
        return vals.length !== new Set(vals).size;
      },

      setToolKey: (id, raw) => {
        const norm = normalizeShortcutKey(raw);
        if (!norm) return false;
        set((s) => ({
          toolKeyOverrides: { ...s.toolKeyOverrides, [id]: norm },
        }));
        return true;
      },

      setActionKey: (id, raw) => {
        const norm = normalizeShortcutKey(raw);
        if (!norm) return false;
        set((s) => ({
          actionKeyOverrides: { ...s.actionKeyOverrides, [id]: norm },
        }));
        return true;
      },

      resetToolKeys: () => set({ toolKeyOverrides: {} }),

      resetActionKeys: () => set({ actionKeyOverrides: {} }),
    }),
    {
      name: "dotcreater-shortcuts-v2",
      partialize: (s) => ({
        toolKeyOverrides: s.toolKeyOverrides,
        actionKeyOverrides: s.actionKeyOverrides,
      }),
    },
  ),
);

export function formatToolKeysForHelp(): string {
  const keys = mergeToolKeys(useShortcutStore.getState().toolKeyOverrides);
  return `${keys.pen.toUpperCase()} / ${keys.eraser.toUpperCase()} / ${keys.fill.toUpperCase()} / ${keys.color.toUpperCase()}`;
}

export { DEFAULT_ACTION_KEYS, DEFAULT_TOOL_KEYS };
