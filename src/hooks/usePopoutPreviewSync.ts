import { useEffect } from "react";
import { featureEnabled } from "../lib/featureGate";
import { POPOUT_CHANNEL } from "../lib/popoutChannel";
import { createCollabSnapshot } from "../lib/collab/collabChannel";
import { useEditorStore } from "../store/editorStore";

/** Push current frame to pop-out preview window. */
export function usePopoutPreviewSync() {
  useEffect(() => {
    if (!featureEnabled("popoutPreview")) return;
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(POPOUT_CHANNEL);
    let timer: ReturnType<typeof setTimeout> | null = null;

    const push = () => {
      const st = useEditorStore.getState();
      ch.postMessage({
        type: "frame",
        file: createCollabSnapshot(st.project, st.playFps),
      });
    };

    const unsub = useEditorStore.subscribe((state, prev) => {
      if (
        state.project === prev.project &&
        state.canvasRevision === prev.canvasRevision
      ) {
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(push, 120);
    });

    push();

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
      ch.close();
    };
  }, []);
}
