import { useEffect } from "react";

import { limits } from "../lib/featureGate";
import { writeProjectAutosave } from "../lib/projectAutosave";
import { useEditorStore } from "../store/editorStore";

const DEBOUNCE_MS = 2000;

/** Debounced autosave of the current project to IndexedDB. */
export function useProjectAutosave(): void {
  useEffect(() => {
    if (!limits().canAutosave) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const { project, playFps } = useEditorStore.getState();
        void writeProjectAutosave(project, playFps);
      }, DEBOUNCE_MS);
    };

    const unsub = useEditorStore.subscribe((state, prev) => {
      if (state.project !== prev.project || state.playFps !== prev.playFps) {
        schedule();
      }
    });

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
    };
  }, []);
}
