import { useState } from "react";
import { ModalPortal } from "./ModalPortal";
import { useTranslation } from "../hooks/useTranslation";
import {
  ACTION_SHORTCUT_IDS,
  TOOL_SHORTCUT_IDS,
  type ActionShortcutId,
  type ToolShortcutId,
} from "../lib/shortcutBindings";
import {
  formatToolKeysForHelp,
  useShortcutStore,
} from "../store/shortcutStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

type Row = { keys: string; action: string };

function Section({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section className="shortcuts-help-section">
      <h3 className="shortcuts-help-section-title">{title}</h3>
      <table className="shortcuts-help-table">
        <tbody>
          {rows.map((row) => (
            <tr key={`${title}-${row.keys}-${row.action}`}>
              <th scope="row">{row.keys}</th>
              <td>{row.action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const ACTION_LABEL_KEYS: Record<ActionShortcutId, string> = {
  zoomIn: "help.actions.zoomIn",
  zoomOut: "help.actions.zoomOut",
  swapColors: "help.actions.swapColors",
  transparent: "help.actions.transparent",
  toggleOnion: "help.actions.toggleOnion",
};

const TOOL_LABEL_KEYS: Record<ToolShortcutId, string> = {
  pen: "help.tools.pen",
  eraser: "help.tools.eraser",
  fill: "help.tools.fill",
  color: "help.tools.color",
  shape: "help.tools.shape",
  rect: "help.tools.rect",
  move: "help.tools.move",
};

export function ShortcutsHelpModal({ open, onClose }: Props) {
  const { t } = useTranslation();
  const resolvedToolKeys = useShortcutStore((s) => s.resolvedToolKeys);
  const setToolKey = useShortcutStore((s) => s.setToolKey);
  const resolvedActionKeys = useShortcutStore((s) => s.resolvedActionKeys);
  const setActionKey = useShortcutStore((s) => s.setActionKey);
  const resetToolKeys = useShortcutStore((s) => s.resetToolKeys);
  const resetActionKeys = useShortcutStore((s) => s.resetActionKeys);
  const hasDuplicateKeys = useShortcutStore((s) => s.hasDuplicateKeys);
  const keys = resolvedToolKeys();
  const actionKeys = resolvedActionKeys();
  const [draft, setDraft] = useState<Partial<Record<ToolShortcutId, string>>>({});
  const [actionDraft, setActionDraft] = useState<
    Partial<Record<ActionShortcutId, string>>
  >({});

  const fileRows: Row[] = [
    { keys: "Ctrl+S", action: t("help.rows.saveProject") },
    { keys: "Ctrl+Shift+S", action: t("help.rows.saveProjectAs") },
    { keys: "Ctrl+Shift+O", action: t("help.rows.openProject") },
    { keys: "Ctrl+O", action: t("help.rows.importImage") },
  ];

  const editRows: Row[] = [
    { keys: "Ctrl+Z / Ctrl+Y", action: t("help.rows.undoRedo") },
    { keys: "Ctrl+A", action: t("help.rows.selectAll") },
    { keys: "Ctrl+C / X / V", action: t("help.rows.clipboard") },
    { keys: "Enter / Esc", action: t("help.rows.selectionCommit") },
    { keys: "Delete", action: t("help.rows.deleteSelection") },
    { keys: "Shift+H / V", action: t("help.rows.flipSelection") },
  ];

  const toolRows: Row[] = [
    { keys: formatToolKeysForHelp(), action: t("help.rows.tools") },
    {
      keys: `${keys.shape.toUpperCase()} / ${keys.rect.toUpperCase()} / ${keys.move.toUpperCase()}`,
      action: t("help.rows.tools2"),
    },
  ];

  const viewRows: Row[] = [
    {
      keys: `${actionKeys.zoomOut.toUpperCase()} / ${actionKeys.zoomIn.toUpperCase()}`,
      action: t("help.rows.zoom"),
    },
    { keys: "Ctrl+Wheel", action: t("help.rows.zoomWheel") },
    { keys: "Ctrl+0", action: t("help.rows.fitView") },
  ];

  const animRows: Row[] = [
    { keys: "Space", action: t("help.rows.togglePlay") },
    { keys: "—", action: t("help.rows.playTagScope") },
    { keys: "← / →", action: t("help.rows.frameNav") },
    { keys: "Ctrl+Shift+D", action: t("help.rows.duplicateFrame") },
    {
      keys: actionKeys.toggleOnion.toUpperCase(),
      action: t("help.rows.onionToggle"),
    },
    { keys: "Esc", action: t("help.rows.multiSelectClear") },
    { keys: "Shift+Wheel", action: t("help.rows.timelineScroll") },
    { keys: "—", action: t("help.rows.copyPrevFrame") },
    { keys: "⊞", action: t("help.rows.referenceLayer") },
  ];

  const otherRows: Row[] = [
    { keys: "?", action: t("help.rows.openHelp") },
    { keys: "Enter / Esc", action: t("help.rows.aiPreview") },
  ];

  const commitActionDraft = (id: ActionShortcutId) => {
    const raw = actionDraft[id];
    if (raw == null) return;
    setActionKey(id, raw);
    setActionDraft((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
  };

  const commitDraft = (id: ToolShortcutId) => {
    const raw = draft[id];
    if (raw == null) return;
    setToolKey(id, raw);
    setDraft((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
  };

  return (
    <ModalPortal open={open}>
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel shortcuts-help-modal"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="shortcuts-help-title"
        >
          <header className="modal-header">
            <h2 id="shortcuts-help-title">{t("help.title")}</h2>
            <button
              type="button"
              className="icon-btn ghost"
              onClick={onClose}
              aria-label={t("common.close")}
            >
              ×
            </button>
          </header>
          <div className="modal-body shortcuts-help-body">
            <p className="shortcuts-help-lead">{t("help.lead")}</p>
            <Section title={t("help.section.file")} rows={fileRows} />
            <Section title={t("help.section.edit")} rows={editRows} />
            <Section title={t("help.section.tools")} rows={toolRows} />
            <Section title={t("help.section.view")} rows={viewRows} />
            <Section title={t("help.section.animation")} rows={animRows} />
            <Section title={t("help.section.other")} rows={otherRows} />

            <section className="shortcuts-help-section shortcuts-custom">
              <h3 className="shortcuts-help-section-title">
                {t("help.section.custom")}
              </h3>
              <p className="shortcuts-help-note">{t("help.customNote")}</p>
              {hasDuplicateKeys() && (
                <p className="shortcuts-help-warn">{t("help.customDuplicate")}</p>
              )}
              <ul className="shortcuts-custom-list">
                {TOOL_SHORTCUT_IDS.map((id) => (
                  <li key={id}>
                    <span>{t(TOOL_LABEL_KEYS[id])}</span>
                    <input
                      type="text"
                      maxLength={1}
                      className="shortcuts-custom-input"
                      value={draft[id] ?? keys[id]}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [id]: e.target.value }))
                      }
                      onBlur={() => commitDraft(id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitDraft(id);
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      aria-label={t(TOOL_LABEL_KEYS[id])}
                    />
                  </li>
                ))}
              </ul>
              <h4 className="shortcuts-custom-subtitle">
                {t("help.section.customActions")}
              </h4>
              <ul className="shortcuts-custom-list">
                {ACTION_SHORTCUT_IDS.map((id) => (
                  <li key={id}>
                    <span>{t(ACTION_LABEL_KEYS[id])}</span>
                    <input
                      type="text"
                      maxLength={1}
                      className="shortcuts-custom-input"
                      value={actionDraft[id] ?? actionKeys[id]}
                      onChange={(e) =>
                        setActionDraft((d) => ({ ...d, [id]: e.target.value }))
                      }
                      onBlur={() => commitActionDraft(id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          commitActionDraft(id);
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      aria-label={t(ACTION_LABEL_KEYS[id])}
                    />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="chip-btn"
                onClick={() => {
                  resetToolKeys();
                  resetActionKeys();
                  setDraft({});
                  setActionDraft({});
                }}
              >
                {t("help.customReset")}
              </button>
            </section>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
