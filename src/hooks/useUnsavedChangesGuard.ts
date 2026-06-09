import { useEffect } from "react";
import { useEditorStore } from "../store/editorStore";

/** Warn when closing the tab with unsaved edits since last save/load. */
export function useUnsavedChangesGuard() {
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const { historyIndex, savedHistoryIndex } = useEditorStore.getState();
      if (historyIndex > savedHistoryIndex) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);
}
