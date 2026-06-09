import { useEffect } from "react";

import { loadPersistedGcreatHandle } from "../lib/projectFileSave";
import { useEditorStore } from "../store/editorStore";

export function useRestoreGcreatHandle(): void {
  useEffect(() => {
    let cancelled = false;
    loadPersistedGcreatHandle().then((handle) => {
      if (cancelled || !handle) return;
      useEditorStore.setState({
        gcreatSaveHandle: handle,
        gcreatSaveFileName: handle.name,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);
}
