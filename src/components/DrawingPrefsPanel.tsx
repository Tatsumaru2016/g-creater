import { useTranslation } from "../hooks/useTranslation";
import { useDrawingPrefsStore } from "../store/drawingPrefsStore";

export function DrawingPrefsPanel() {
  const { t } = useTranslation();
  const penPressureEnabled = useDrawingPrefsStore((s) => s.penPressureEnabled);
  const penPressureMode = useDrawingPrefsStore((s) => s.penPressureMode);
  const tabletCoalescedEvents = useDrawingPrefsStore(
    (s) => s.tabletCoalescedEvents,
  );
  const setPenPressureEnabled = useDrawingPrefsStore(
    (s) => s.setPenPressureEnabled,
  );
  const setPenPressureMode = useDrawingPrefsStore((s) => s.setPenPressureMode);
  const setTabletCoalescedEvents = useDrawingPrefsStore(
    (s) => s.setTabletCoalescedEvents,
  );

  return (
    <section className="drawing-prefs-panel">
      <h3 className="modal-subheading">{t("drawingPrefs.title")}</h3>
      <label className="toggle-chip">
        <input
          type="checkbox"
          checked={penPressureEnabled}
          onChange={(e) => setPenPressureEnabled(e.target.checked)}
        />
        {t("drawingPrefs.penPressure")}
      </label>
      <label className="modal-field">
        <span>{t("drawingPrefs.pressureMode")}</span>
        <select
          value={penPressureMode}
          disabled={!penPressureEnabled}
          onChange={(e) =>
            setPenPressureMode(e.target.value as "opacity" | "size")
          }
        >
          <option value="opacity">{t("drawingPrefs.modeOpacity")}</option>
          <option value="size">{t("drawingPrefs.modeSize")}</option>
        </select>
      </label>
      <label className="toggle-chip">
        <input
          type="checkbox"
          checked={tabletCoalescedEvents}
          onChange={(e) => setTabletCoalescedEvents(e.target.checked)}
        />
        {t("drawingPrefs.coalesced")}
      </label>
    </section>
  );
}
