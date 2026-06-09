import { useEffect } from "react";
import { loadPersistedSaveHandle } from "../lib/pngFileSave";
import { useEditorStore } from "../store/editorStore";

/** Restore last PNG save file handle from IndexedDB (same browser session / revisit). */
export function useRestorePngSaveHandle(): void {
  useEffect(() => {
    let cancelled = false;
    loadPersistedSaveHandle().then((handle) => {
      if (cancelled || !handle) return;
      useEditorStore.setState({
        pngSaveHandle: handle,
        pngSaveFileName: handle.name,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);
}
