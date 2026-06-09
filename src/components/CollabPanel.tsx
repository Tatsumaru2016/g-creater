import { useTranslation } from "../hooks/useTranslation";
import { exportCollabBundle, importCollabBundle } from "../lib/collab/collabFile";
import { notifyError, notifySuccess } from "../lib/notify";
import { useCollabStore } from "../store/collabStore";
import { useEditorStore } from "../store/editorStore";

export function CollabPanel() {
  const { t } = useTranslation();
  const enabled = useCollabStore((s) => s.enabled);
  const roomId = useCollabStore((s) => s.roomId);
  const isHost = useCollabStore((s) => s.isHost);
  const setEnabled = useCollabStore((s) => s.setEnabled);
  const setRoomId = useCollabStore((s) => s.setRoomId);
  const setIsHost = useCollabStore((s) => s.setIsHost);

  const onExport = async () => {
    try {
      await exportCollabBundle(
        useEditorStore.getState().project,
        useEditorStore.getState().playFps,
      );
      notifySuccess(t("collab.exportDone"));
    } catch (err) {
      notifyError(err);
    }
  };

  const onImport = async () => {
    try {
      const applied = await importCollabBundle();
      if (!applied) return;
      useEditorStore.setState({
        project: applied.project,
        playFps: applied.playFps,
        canvasRevision: useEditorStore.getState().canvasRevision + 1,
      });
      notifySuccess(t("collab.importDone"));
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <section className="collab-panel">
      <h3 className="modal-subheading">{t("collab.title")}</h3>
      <p className="modal-lead">{t("collab.lead")}</p>
      <label className="toggle-chip">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        {t("collab.enableTabs")}
      </label>
      <label className="modal-field">
        <span>{t("collab.roomId")}</span>
        <input
          type="text"
          value={roomId}
          maxLength={32}
          onChange={(e) => setRoomId(e.target.value)}
        />
      </label>
      <label className="toggle-chip">
        <input
          type="checkbox"
          checked={isHost}
          disabled={!enabled}
          onChange={(e) => setIsHost(e.target.checked)}
        />
        {t("collab.hostRole")}
      </label>
      <div className="collab-file-actions">
        <button type="button" className="btn ghost" onClick={() => void onExport()}>
          {t("collab.exportBundle")}
        </button>
        <button type="button" className="btn ghost" onClick={() => void onImport()}>
          {t("collab.importBundle")}
        </button>
      </div>
    </section>
  );
}
