import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { notifyError, notifyInfo } from "../lib/notify";
import { compositeFrame } from "../lib/composite";
import {
  buildFolderImportPreview,
  MAX_FOLDER_IMPORT_COUNT,
  type FolderImportPreview,
} from "../lib/folderImport";
import { useEditorStore } from "../store/editorStore";
import { DEFAULT_FRAME_TAG, normalizeFrameTag } from "../lib/frameMeta";
import { playbackFrameIndices } from "../lib/playback";
import { AnimationTagsPanel } from "./AnimationTagsPanel";
import { FolderImportPreviewModal } from "./FolderImportPreviewModal";
import { FrameCompareModal } from "./FrameCompareModal";
import { FrameMetaBar } from "./FrameMetaBar";
import {
  IconDuplicate,
  IconPause,
  IconPlay,
  IconFolder,
  IconPlus,
  IconTrash,
} from "./icons";

function FrameThumb({
  frameIndex,
  width,
  height,
}: {
  frameIndex: number;
  width: number;
  height: number;
}) {
  const frames = useEditorStore((s) => s.project.frames);
  const frame = frames[frameIndex];
  const comp = useMemo(
    () => compositeFrame(frame, width, height),
    [frame, width, height],
  );
  const max = 34;
  const scale = Math.min(max / width, max / height);
  const sw = Math.max(1, Math.floor(width * scale));
  const sh = Math.max(1, Math.floor(height * scale));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const thumb = ctx.createImageData(sw, sh);
    const td = thumb.data;
    for (let y = 0; y < sh; y++) {
      const sy = Math.min(height - 1, Math.floor((y * height) / sh));
      for (let x = 0; x < sw; x++) {
        const sx = Math.min(width - 1, Math.floor((x * width) / sw));
        const si = (sy * width + sx) * 4;
        const di = (y * sw + x) * 4;
        td[di] = comp[si];
        td[di + 1] = comp[si + 1];
        td[di + 2] = comp[si + 2];
        td[di + 3] = comp[si + 3];
      }
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sw, sh);
    ctx.putImageData(thumb, 0, 0);
  }, [comp, width, height, sw, sh]);

  return (
    <canvas
      ref={canvasRef}
      className="frame-thumb"
      width={sw}
      height={sh}
      style={{ width: sw, height: sh }}
    />
  );
}

export function TimelinePanel() {
  const { t } = useTranslation();
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [folderLoading, setFolderLoading] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [dragFrameIndex, setDragFrameIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const frameCellRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const skipClickAfterDrag = useRef(false);
  const framesWrapRef = useRef<HTMLDivElement>(null);

  const setFrameCellRef = useCallback(
    (index: number, el: HTMLButtonElement | null) => {
      if (el) frameCellRefs.current.set(index, el);
      else frameCellRefs.current.delete(index);
    },
    [],
  );

  const [folderPreview, setFolderPreview] = useState<FolderImportPreview | null>(
    null,
  );
  const [folderPreviewOpen, setFolderPreviewOpen] = useState(false);
  const importImagesAsFrames = useEditorStore((s) => s.importImagesAsFrames);
  const project = useEditorStore((s) => s.project);
  const selectFrame = useEditorStore((s) => s.selectFrame);
  const selectedFrameIndices = useEditorStore((s) => s.selectedFrameIndices);
  const addFrame = useEditorStore((s) => s.addFrame);
  const duplicateFrame = useEditorStore((s) => s.duplicateFrame);
  const deleteFrame = useEditorStore((s) => s.deleteFrame);
  const onionSkin = useEditorStore((s) => s.onionSkin);
  const toggleOnionSkin = useEditorStore((s) => s.toggleOnionSkin);
  const onionBefore = useEditorStore((s) => s.onionBefore);
  const onionAfter = useEditorStore((s) => s.onionAfter);
  const setOnionRange = useEditorStore((s) => s.setOnionRange);
  const onionOpacity = useEditorStore((s) => s.onionOpacity);
  const setOnionOpacity = useEditorStore((s) => s.setOnionOpacity);
  const reorderFrame = useEditorStore((s) => s.reorderFrame);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setPlaying = useEditorStore((s) => s.setPlaying);
  const playFps = useEditorStore((s) => s.playFps);
  const setPlayFps = useEditorStore((s) => s.setPlayFps);
  const playScopedToTag = useEditorStore((s) => s.playScopedToTag);
  const togglePlayScopedToTag = useEditorStore((s) => s.togglePlayScopedToTag);

  const { frames, currentFrameIndex, width, height } = project;

  useEffect(() => {
    frameCellRefs.current
      .get(currentFrameIndex)
      ?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  }, [currentFrameIndex, frames.length]);

  const runFolderImport = async (preview: FolderImportPreview) => {
    setFolderLoading(true);
    try {
      const { imported, startFrame } = await importImagesAsFrames(
        [],
        preview.entries,
      );
      const from = startFrame + 1;
      const to = startFrame + imported;
      const lines = [
        t("timeline.folderDoneLine1", { imported }),
        t("timeline.folderDoneLine2", {
          from: String(from).padStart(2, "0"),
          to: String(to).padStart(2, "0"),
          w: width,
          h: height,
        }),
      ];
      if (preview.truncated > 0) {
        lines.push(t("timeline.folderTruncated", { n: preview.truncated }));
      }
      if (preview.skippedDeep > 0) {
        lines.push(t("timeline.folderSkippedDeep", { n: preview.skippedDeep }));
      }
      if (preview.skippedNonImage > 0) {
        lines.push(
          t("timeline.folderSkippedNonImage", { n: preview.skippedNonImage }),
        );
      }
      notifyInfo(lines.join("\n"));
      if (imported >= 2) setCompareOpen(true);
    } catch (err) {
      notifyError(err);
    } finally {
      setFolderLoading(false);
      setFolderPreviewOpen(false);
      setFolderPreview(null);
    }
  };

  const onFolderPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const all = [...(e.currentTarget.files ?? [])];
    e.currentTarget.value = "";
    if (!all.length) return;

    const uncapped = buildFolderImportPreview(all, 10_000);
    if (uncapped.entries.length === 0) {
      notifyInfo(t("timeline.folderEmpty"));
      return;
    }

    if (uncapped.entries.length > MAX_FOLDER_IMPORT_COUNT) {
      const ok = confirm(
        t("timeline.folderConfirm", {
          count: uncapped.entries.length,
          max: MAX_FOLDER_IMPORT_COUNT,
        }),
      );
      if (!ok) return;
    }

    const preview = buildFolderImportPreview(all);
    setFolderPreview(preview);
    setFolderPreviewOpen(true);
  };

  useEffect(() => {
    const wrap = framesWrapRef.current;
    if (!wrap) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.shiftKey || e.ctrlKey) return;
      e.preventDefault();
      wrap.scrollLeft += e.deltaY;
    };
    wrap.addEventListener("wheel", onWheel, { passive: false });
    return () => wrap.removeEventListener("wheel", onWheel);
  }, [frames.length]);

  const playIndices = useMemo(
    () =>
      playbackFrameIndices(frames, currentFrameIndex, playScopedToTag),
    [frames, currentFrameIndex, playScopedToTag],
  );

  useEffect(() => {
    if (!isPlaying || playIndices.length < 2) return;
    const id = setInterval(() => {
      const s = useEditorStore.getState();
      const indices = playbackFrameIndices(
        s.project.frames,
        s.project.currentFrameIndex,
        s.playScopedToTag,
      );
      if (indices.length < 2) return;
      const cur = s.project.currentFrameIndex;
      const pos = indices.indexOf(cur);
      const next =
        pos < 0
          ? indices[0]
          : indices[(pos + 1) % indices.length];
      s.setFrame(next);
    }, 1000 / playFps);
    return () => clearInterval(id);
  }, [isPlaying, playFps, playIndices.length, playScopedToTag]);

  return (
    <section className="timeline-panel">
      <input
        ref={folderInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp,image/bmp,.png,.jpg,.jpeg,.gif,.webp,.bmp"
        multiple
        hidden
        onChange={onFolderPicked}
        {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
      />

      <div className="timeline-toolbar">
        <div className="timeline-left">
          <h2>{t("timeline.title")}</h2>
          <button
            type="button"
            className={`icon-btn round ${isPlaying ? "active" : ""}`}
            onClick={() => setPlaying(!isPlaying)}
            title={t("timeline.play")}
          >
            {isPlaying ? <IconPause /> : <IconPlay />}
          </button>
          <label className="fps-field">
            <span>{t("common.fps")}</span>
            <input
              type="number"
              min={1}
              max={60}
              value={playFps}
              onChange={(e) => setPlayFps(+e.target.value || 8)}
            />
          </label>
          <label
            className={`toggle-chip play-scope-chip ${playScopedToTag ? "active" : ""}`}
            title={t("timeline.playTagScopeTitle")}
          >
            <input
              type="checkbox"
              checked={playScopedToTag}
              onChange={togglePlayScopedToTag}
            />
            {t("timeline.playTagScope")}
          </label>
        </div>

        <div className="timeline-actions">
          <button
            type="button"
            className="icon-btn timeline-folder-btn"
            disabled={folderLoading}
            onClick={() => folderInputRef.current?.click()}
            title={t("timeline.importFolder", { max: MAX_FOLDER_IMPORT_COUNT })}
          >
            <IconFolder />
          </button>
          <button type="button" className="icon-btn" onClick={addFrame} title={t("timeline.addFrame")}>
            <IconPlus />
          </button>
          <button type="button" className="icon-btn" onClick={duplicateFrame} title={t("common.duplicate")}>
            <IconDuplicate />
          </button>
          <button type="button" className="icon-btn danger" onClick={deleteFrame} title={t("common.delete")}>
            <IconTrash />
          </button>
          {frames.length >= 2 && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setCompareOpen(true)}
              title={t("timeline.compareTitle")}
            >
              ⇄
            </button>
          )}
        </div>

        <div className="onion-controls">
          <label className="toggle-chip">
            <input type="checkbox" checked={onionSkin} onChange={toggleOnionSkin} />
            {t("timeline.onion")}
          </label>
          <label className="mini-field">
            {t("timeline.before")}
            <input
              type="number"
              min={0}
              max={5}
              value={onionBefore}
              onChange={(e) => setOnionRange(+e.target.value, onionAfter)}
            />
          </label>
          <label className="mini-field">
            {t("timeline.after")}
            <input
              type="number"
              min={0}
              max={5}
              value={onionAfter}
              onChange={(e) => setOnionRange(onionBefore, +e.target.value)}
            />
          </label>
          {onionSkin && (
            <label className="mini-field onion-opacity-field">
              {t("timeline.onionOpacity")}
              <input
                type="range"
                min={10}
                max={90}
                value={Math.round(onionOpacity * 100)}
                onChange={(e) => setOnionOpacity(+e.target.value / 100)}
              />
            </label>
          )}
        </div>
      </div>

      <div className="timeline-panel-scroll">
        <FrameMetaBar />
        <AnimationTagsPanel />

        <p className="timeline-status-line">
          {selectedFrameIndices.length > 1
            ? t("timeline.statusMulti", {
                current: currentFrameIndex + 1,
                total: frames.length,
                selected: selectedFrameIndices.length,
              })
            : t("timeline.statusSingle", {
                current: currentFrameIndex + 1,
                total: frames.length,
              })}
          <span className="timeline-status-hint"> · {t("timeline.frameDragHint")}</span>
        </p>
      </div>

      <div className="timeline-frames-wrap" ref={framesWrapRef}>
        <div className="frame-strip">
          {frames.map((f, i) => {
            const tag = normalizeFrameTag(f.tag);
            const tagBadge =
              tag !== DEFAULT_FRAME_TAG ? tag.slice(0, 6) : null;
            const multiSelected = selectedFrameIndices.includes(i);
            const isDropTarget = dropTargetIndex === i && dragFrameIndex !== null;
            return (
              <button
                key={f.id}
                ref={(el) => setFrameCellRef(i, el)}
                type="button"
                draggable
                className={`frame-cell ${i === currentFrameIndex ? "active" : ""} ${multiSelected ? "selected" : ""} ${isDropTarget ? "drop-target" : ""}`}
                onClick={(e) => {
                  if (skipClickAfterDrag.current) {
                    skipClickAfterDrag.current = false;
                    return;
                  }
                  selectFrame(i, { ctrlKey: e.ctrlKey, shiftKey: e.shiftKey });
                }}
                onDoubleClick={(e) => {
                  e.preventDefault();
                  selectFrame(i);
                  requestAnimationFrame(() => {
                    document.getElementById("frame-name-input")?.focus();
                    (
                      document.getElementById(
                        "frame-name-input",
                      ) as HTMLInputElement | null
                    )?.select();
                  });
                }}
                onDragStart={() => setDragFrameIndex(i)}
                onDragEnd={() => {
                  setDragFrameIndex(null);
                  setDropTargetIndex(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetIndex(i);
                }}
                onDragLeave={() => {
                  if (dropTargetIndex === i) setDropTargetIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  skipClickAfterDrag.current = true;
                  if (dragFrameIndex != null && dragFrameIndex !== i) {
                    reorderFrame(dragFrameIndex, i);
                  }
                  setDragFrameIndex(null);
                  setDropTargetIndex(null);
                }}
                title={
                  tagBadge ? `${f.name} · ${tag}` : f.name
                }
              >
                <FrameThumb frameIndex={i} width={width} height={height} />
                {tagBadge && (
                  <span className="frame-tag-badge">{tagBadge}</span>
                )}
                <span className="frame-num">{String(i + 1).padStart(2, "0")}</span>
              </button>
            );
          })}
        </div>
      </div>

      <FrameCompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
      />

      <FolderImportPreviewModal
        open={folderPreviewOpen}
        preview={folderPreview}
        busy={folderLoading}
        onClose={() => {
          setFolderPreviewOpen(false);
          setFolderPreview(null);
        }}
        onConfirm={() => {
          if (folderPreview) void runFolderImport(folderPreview);
        }}
      />
    </section>
  );
}
