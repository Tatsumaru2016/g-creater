import { useEffect, useRef } from "react";
import {
  applyCollabSnapshot,
  createCollabSnapshot,
  getCollabClientId,
  openCollabChannel,
  type CollabMessage,
} from "../lib/collab/collabChannel";
import { featureEnabled } from "../lib/featureGate";
import { useCollabStore } from "../store/collabStore";
import { useEditorStore } from "../store/editorStore";

/** Same-browser tab sync over BroadcastChannel (no cloud server). */
export function useCollabSync() {
  const enabled = useCollabStore((s) => s.enabled);
  const roomId = useCollabStore((s) => s.roomId);
  const isHost = useCollabStore((s) => s.isHost);
  const revisionRef = useRef(0);
  const applyingRemoteRef = useRef(false);

  useEffect(() => {
    if (!featureEnabled("collab")) return;
    if (!enabled) return;
    const ch = openCollabChannel(roomId);
    if (!ch) return;

    const clientId = getCollabClientId();
    const hello: CollabMessage = { type: "hello", roomId, clientId };
    ch.postMessage(hello);

    let timer: ReturnType<typeof setTimeout> | null = null;
    const pushSnapshot = () => {
      if (!isHost || applyingRemoteRef.current) return;
      revisionRef.current += 1;
      const st = useEditorStore.getState();
      const file = createCollabSnapshot(st.project, st.playFps);
      const msg: CollabMessage = {
        type: "snapshot",
        roomId,
        clientId,
        file,
        revision: revisionRef.current,
      };
      ch.postMessage(msg);
    };
    const unsub = useEditorStore.subscribe((state, prev) => {
      if (state.project === prev.project && state.playFps === prev.playFps) {
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(pushSnapshot, 400);
    });

    ch.onmessage = (ev: MessageEvent<CollabMessage>) => {
      const msg = ev.data;
      if (!msg || msg.roomId !== roomId) return;
      if (msg.type === "snapshot" && msg.clientId !== clientId) {
        if (!isHost) {
          applyingRemoteRef.current = true;
          try {
            const { project, playFps } = applyCollabSnapshot(msg.file);
            useEditorStore.setState({
              project,
              playFps,
              canvasRevision: useEditorStore.getState().canvasRevision + 1,
            });
            useCollabStore.getState().setRemoteRevision(msg.revision);
          } finally {
            applyingRemoteRef.current = false;
          }
        }
      }
    };

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
      ch.close();
    };
  }, [enabled, roomId, isHost]);
}
