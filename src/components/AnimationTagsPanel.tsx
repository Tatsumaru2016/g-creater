import { useMemo, useState } from "react";
import { useTranslation } from "../hooks/useTranslation";
import {
  DEFAULT_FRAME_TAG,
  deriveFrameAnimations,
} from "../lib/frameMeta";
import { useEditorStore } from "../store/editorStore";

export function AnimationTagsPanel() {
  const { t } = useTranslation();
  const frames = useEditorStore((s) => s.project.frames);
  const playFps = useEditorStore((s) => s.playFps);
  const tagFps = useEditorStore((s) => s.project.animationTagFps);
  const selected = useEditorStore((s) => s.selectedFrameIndices);
  const selectFrame = useEditorStore((s) => s.selectFrame);
  const applyTagToSelectedFrames = useEditorStore(
    (s) => s.applyTagToSelectedFrames,
  );
  const setAnimationTagFps = useEditorStore((s) => s.setAnimationTagFps);
  const reorderFrame = useEditorStore((s) => s.reorderFrame);

  const [bulkTag, setBulkTag] = useState("");

  const groups = useMemo(() => deriveFrameAnimations(frames), [frames]);

  if (frames.length === 0) return null;

  const selectionLabel =
    selected.length > 1
      ? t("tags.selectionMany", { count: selected.length })
      : t("tags.selectionOne", { n: selected[0] + 1 });

  return (
    <div className="animation-tags-panel">
      <div className="animation-tags-head">
        <h3>{t("tags.title")}</h3>
        <span className="animation-tags-hint">{selectionLabel}</span>
      </div>

      <div className="animation-tags-bulk">
        <input
          type="text"
          className="animation-tags-input"
          value={bulkTag}
          placeholder={DEFAULT_FRAME_TAG}
          maxLength={32}
          onChange={(e) => setBulkTag(e.target.value)}
        />
        <button
          type="button"
          className="chip-btn"
          onClick={() => {
            applyTagToSelectedFrames(bulkTag);
            setBulkTag("");
          }}
        >
          {t("tags.applyToSelected")}
        </button>
      </div>

      <ul className="animation-tags-list">
        {groups.map((g) => {
          const fps = tagFps?.[g.name] ?? playFps;
          return (
            <li key={g.name} className="animation-tags-item">
              <div className="animation-tags-item-head">
                <span className="animation-tags-name">{g.name}</span>
                <span className="animation-tags-count">
                  {t("tags.frameCount", { count: g.frameIndices.length })}
                </span>
                <label className="mini-field animation-tags-fps">
                  FPS
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={fps}
                    onChange={(e) =>
                      setAnimationTagFps(g.name, +e.target.value || playFps)
                    }
                  />
                </label>
              </div>
              <div className="animation-tags-frames">
                {g.frameIndices.map((fi, orderIdx) => (
                  <span key={frames[fi].id} className="animation-tags-frame-chip">
                    <button
                      type="button"
                      className={`chip-btn sm ${selected.includes(fi) ? "active" : ""}`}
                      onClick={(e) =>
                        selectFrame(fi, {
                          ctrlKey: e.ctrlKey,
                          shiftKey: e.shiftKey,
                        })
                      }
                      title={frames[fi].name}
                    >
                      {String(fi + 1).padStart(2, "0")}
                    </button>
                    {orderIdx > 0 && (
                      <button
                        type="button"
                        className="chip-btn sm ghost"
                        title={t("tags.moveEarlier")}
                        onClick={() => reorderFrame(fi, g.frameIndices[orderIdx - 1])}
                      >
                        ←
                      </button>
                    )}
                    {orderIdx < g.frameIndices.length - 1 && (
                      <button
                        type="button"
                        className="chip-btn sm ghost"
                        title={t("tags.moveLater")}
                        onClick={() =>
                          reorderFrame(fi, g.frameIndices[orderIdx + 1])
                        }
                      >
                        →
                      </button>
                    )}
                  </span>
                ))}
                <button
                  type="button"
                  className="chip-btn sm"
                  onClick={() => {
                    const indices = g.frameIndices;
                    selectFrame(indices[0], {});
                    for (let i = 1; i < indices.length; i++) {
                      useEditorStore.getState().selectFrame(indices[i], {
                        ctrlKey: true,
                      });
                    }
                  }}
                >
                  {t("tags.selectAll")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
