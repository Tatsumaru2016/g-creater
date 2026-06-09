import { useTranslation } from "../hooks/useTranslation";
import { DEFAULT_FRAME_TAG, framePivot } from "../lib/frameMeta";
import { useEditorStore } from "../store/editorStore";

export function FrameMetaBar() {
  const { t } = useTranslation();
  const width = useEditorStore((s) => s.project.width);
  const height = useEditorStore((s) => s.project.height);
  const frameIndex = useEditorStore((s) => s.project.currentFrameIndex);
  const frame = useEditorStore((s) => s.project.frames[frameIndex]);
  const setFrameMeta = useEditorStore((s) => s.setFrameMeta);
  const applyFramePivotPreset = useEditorStore((s) => s.applyFramePivotPreset);
  const alignAllFramesToActiveLayer = useEditorStore(
    (s) => s.alignAllFramesToActiveLayer,
  );
  const applyPivotPresetToAllFrames = useEditorStore(
    (s) => s.applyPivotPresetToAllFrames,
  );
  const reportFrameAlignment = useEditorStore((s) => s.reportFrameAlignment);
  const copyPreviousFrameToActiveLayer = useEditorStore(
    (s) => s.copyPreviousFrameToActiveLayer,
  );
  const frameCount = useEditorStore((s) => s.project.frames.length);

  if (!frame) return null;

  const pivot = framePivot(frame, width, height);
  const tag = frame.tag?.trim() || DEFAULT_FRAME_TAG;
  const showTagBadge = tag !== DEFAULT_FRAME_TAG;

  return (
    <div className="frame-meta-bar">
      <label className="frame-meta-field">
        <span>{t("timeline.frameName")}</span>
        <input
          id="frame-name-input"
          type="text"
          value={frame.name}
          maxLength={48}
          onChange={(e) => setFrameMeta({ name: e.target.value })}
        />
      </label>
      <label className="frame-meta-field">
        <span>{t("timeline.frameTag")}</span>
        <input
          type="text"
          value={frame.tag ?? ""}
          placeholder={DEFAULT_FRAME_TAG}
          maxLength={32}
          onChange={(e) => setFrameMeta({ tag: e.target.value })}
        />
        {showTagBadge && (
          <span className="frame-meta-tag-badge" title={t("timeline.frameTagHint")}>
            {tag}
          </span>
        )}
      </label>
      <div className="frame-meta-pivot">
        <span className="frame-meta-label">{t("timeline.pivot")}</span>
        <label className="mini-field">
          X
          <input
            type="number"
            min={0}
            max={width - 1}
            value={pivot.x}
            onChange={(e) =>
              setFrameMeta({ pivotX: +e.target.value || 0 })
            }
          />
        </label>
        <label className="mini-field">
          Y
          <input
            type="number"
            min={0}
            max={height - 1}
            value={pivot.y}
            onChange={(e) =>
              setFrameMeta({ pivotY: +e.target.value || 0 })
            }
          />
        </label>
        <button
          type="button"
          className="chip-btn"
          onClick={() => applyFramePivotPreset("center")}
          title={t("timeline.pivotCenter")}
        >
          {t("timeline.pivotCenter")}
        </button>
        <button
          type="button"
          className="chip-btn"
          onClick={() => applyFramePivotPreset("bottomCenter")}
          title={t("timeline.pivotBottom")}
        >
          {t("timeline.pivotBottom")}
        </button>
      </div>
      {frameIndex > 0 && (
        <button
          type="button"
          className="chip-btn"
          onClick={() => copyPreviousFrameToActiveLayer()}
          title={t("timeline.copyPrevFrameHint")}
        >
          {t("timeline.copyPrevFrame")}
        </button>
      )}
      {frameCount > 1 && (
        <div className="frame-meta-bulk">
          <button
            type="button"
            className="chip-btn"
            onClick={() => applyPivotPresetToAllFrames("bottomCenter")}
            title={t("timeline.pivotAllBottomHint")}
          >
            {t("timeline.pivotAllBottom")}
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => reportFrameAlignment()}
            title={t("timeline.alignReportHint")}
          >
            {t("timeline.alignReport")}
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => alignAllFramesToActiveLayer()}
            title={t("timeline.alignAllHint")}
          >
            {t("timeline.alignAll")}
          </button>
        </div>
      )}
    </div>
  );
}
