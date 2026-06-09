import { useEffect, useRef } from "react";

import { limits } from "../lib/featureGate";
import {
  clearProjectAutosave,
  readProjectAutosave,
} from "../lib/projectAutosave";
import { useTranslation } from "./useTranslation";
import { useEditorStore } from "../store/editorStore";

/** On first load, offer to restore the last autosaved project. */
export function useProjectRestore(): void {
  const { t } = useTranslation();
  const prompted = useRef(false);

  useEffect(() => {
    if (!limits().canAutosave) return;
    if (prompted.current) return;
    prompted.current = true;

    void (async () => {
      const autosave = await readProjectAutosave();
      if (!autosave) return;

      const savedLabel = new Date(autosave.savedAt).toLocaleString();
      const ok = confirm(
        t("project.restorePrompt", { time: savedLabel }),
      );
      if (ok) {
        useEditorStore.getState().replaceProject(
          autosave.project,
          autosave.playFps,
        );
      } else {
        await clearProjectAutosave();
      }
    })();
  }, [t]);
}
