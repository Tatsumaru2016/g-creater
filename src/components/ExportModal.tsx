import { useEffect, useMemo, useRef, useState } from "react";

import { useTranslation } from "../hooks/useTranslation";
import {
  buildTagPresetSnapshot,
  loadExportPrefs,
  prefsForTag,
  saveExportPrefs,
} from "../lib/exportPrefs";
import {
  currentAnimationTag,
  exportFpsForTag,
  exportFrameIndices,
  suggestedFramesZipName,
  suggestedGifFileName,
  suggestedSpriteBundleName,
} from "../lib/exportScope";
import { DEFAULT_FRAME_TAG, deriveFrameAnimations } from "../lib/frameMeta";
import { limits } from "../lib/featureGate";
import { useEditorStore } from "../store/editorStore";
import type { SpriteSheetLayout } from "../lib/spriteSheet";
import { IndexedExportPreview } from "./IndexedExportPreview";
import { ModalPortal } from "./ModalPortal";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function ExportModal({ open, onClose }: Props) {
  const { t } = useTranslation();
  const project = useEditorStore((s) => s.project);
  const { frames, currentFrameIndex, width, height } = project;
  const frameCount = frames.length;
  const playFps = useEditorStore((s) => s.playFps);
  const activeTag = currentAnimationTag(frames, currentFrameIndex);
  const pngSaveFileName = useEditorStore((s) => s.pngSaveFileName);
  const exportPng = useEditorStore((s) => s.exportPng);
  const exportPngSaveAs = useEditorStore((s) => s.exportPngSaveAs);
  const gcreatSaveFileName = useEditorStore((s) => s.gcreatSaveFileName);
  const saveProject = useEditorStore((s) => s.saveProject);
  const saveProjectAs = useEditorStore((s) => s.saveProjectAs);
  const importProjectFile = useEditorStore((s) => s.importProjectFile);
  const exportAllFramesZip = useEditorStore((s) => s.exportAllFramesZip);
  const exportGif = useEditorStore((s) => s.exportGif);
  const exportSpriteSheet = useEditorStore((s) => s.exportSpriteSheet);
  const exportSpriteSheetBundle = useEditorStore((s) => s.exportSpriteSheetBundle);
  const exportAllTagsBundle = useEditorStore((s) => s.exportAllTagsBundle);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const [presetEditTag, setPresetEditTag] = useState(activeTag);
  const [batchGif, setBatchGif] = useState(true);
  const [batchSprite, setBatchSprite] = useState(true);

  const [layout, setLayout] = useState<SpriteSheetLayout>("grid");
  const [padding, setPadding] = useState(0);
  const [gridColumns, setGridColumns] = useState(0);
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [exportGodot, setExportGodot] = useState(false);
  const [exportUnity, setExportUnity] = useState(false);
  const [exportAseprite, setExportAseprite] = useState(false);
  const [unityPpu, setUnityPpu] = useState(100);
  const [gifUseCurrentTag, setGifUseCurrentTag] = useState(true);
  const [spriteUseCurrentTag, setSpriteUseCurrentTag] = useState(false);
  const [zipUseCurrentTag, setZipUseCurrentTag] = useState(false);
  const [gifStart, setGifStart] = useState(1);
  const [gifEnd, setGifEnd] = useState(Math.max(1, frameCount));
  const [gifLoop, setGifLoop] = useState(0);
  const [busy, setBusy] = useState(false);

  const gifTagIndices = useMemo(
    () => exportFrameIndices(frames, currentFrameIndex, gifUseCurrentTag),
    [frames, currentFrameIndex, gifUseCurrentTag],
  );
  const spriteTagIndices = useMemo(
    () => exportFrameIndices(frames, currentFrameIndex, spriteUseCurrentTag),
    [frames, currentFrameIndex, spriteUseCurrentTag],
  );
  const zipTagIndices = useMemo(
    () => exportFrameIndices(frames, currentFrameIndex, zipUseCurrentTag),
    [frames, currentFrameIndex, zipUseCurrentTag],
  );
  const tagGroups = useMemo(() => deriveFrameAnimations(frames), [frames]);
  const exportFps = useMemo(
    () => exportFpsForTag(project, presetEditTag, playFps),
    [project, presetEditTag, playFps],
  );

  const applyPrefs = (merged: ReturnType<typeof prefsForTag>) => {
    setLayout(merged.layout);
    setPadding(merged.padding);
    setGridColumns(merged.gridColumns);
    setIncludeMetadata(merged.includeMetadata);
    setExportGodot(merged.exportGodot);
    setExportUnity(merged.exportUnity);
    setExportAseprite(merged.exportAseprite);
    setUnityPpu(merged.unityPpu);
    setGifUseCurrentTag(merged.gifUseCurrentTag);
    setSpriteUseCurrentTag(merged.spriteUseCurrentTag);
    setZipUseCurrentTag(merged.zipUseCurrentTag);
    if (merged.gifLoop != null) setGifLoop(merged.gifLoop);
  };

  useEffect(() => {
    if (!open) return;
    const base = loadExportPrefs();
    const tag = base.presetEditTag ?? activeTag;
    setPresetEditTag(tag);
    applyPrefs(prefsForTag(base, tag));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    applyPrefs(prefsForTag(loadExportPrefs(), presetEditTag));
  }, [open, presetEditTag]);

  useEffect(() => {
    if (!open || !gifUseCurrentTag || gifTagIndices.length === 0) return;
    setGifStart(gifTagIndices[0] + 1);
    setGifEnd(gifTagIndices[gifTagIndices.length - 1] + 1);
  }, [open, gifUseCurrentTag, gifTagIndices]);

  useEffect(() => {
    if (!open) return;
    const base = loadExportPrefs();
    const snapshot = buildTagPresetSnapshot({
      gifLoop,
      gifUseCurrentTag,
      spriteUseCurrentTag,
      zipUseCurrentTag,
      layout,
      padding,
      gridColumns,
      includeMetadata,
      exportGodot,
      exportUnity,
      exportAseprite,
      unityPpu,
    });
    saveExportPrefs({
      ...base,
      layout,
      padding,
      gridColumns,
      includeMetadata,
      exportGodot,
      exportUnity,
      exportAseprite,
      unityPpu,
      gifLoop,
      gifUseCurrentTag,
      spriteUseCurrentTag,
      zipUseCurrentTag,
      presetEditTag,
      tagPresets: { ...base.tagPresets, [presetEditTag]: snapshot },
    });
  }, [
    open,
    presetEditTag,
    layout,
    padding,
    gridColumns,
    includeMetadata,
    exportGodot,
    exportUnity,
    exportAseprite,
    unityPpu,
    gifUseCurrentTag,
    spriteUseCurrentTag,
    zipUseCurrentTag,
    gifLoop,
  ]);

  const maxFrame = Math.max(1, frameCount);
  const disabled = frameCount === 0 || busy;
  const gifDisabled =
    disabled ||
    (gifUseCurrentTag ?
      gifTagIndices.length < 1
    : gifStart > gifEnd);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalPortal open={open}>
      <input
        ref={projectInputRef}
        type="file"
        accept={`.gcreat,application/json`}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          void run(() => importProjectFile(file));
        }}
      />
      <div className="modal-overlay" onClick={onClose} role="presentation">
        <div
          className="modal-card modal-card-panel export-modal"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-labelledby="export-modal-title"
        >
          <header className="modal-header">
            <h2 id="export-modal-title">{t("export.title")}</h2>
            <button
              type="button"
              className="icon-btn ghost"
              onClick={onClose}
              aria-label={t("common.close")}
            >
              ×
            </button>
          </header>

          <div className="modal-body export-modal-body">
            <p className="export-modal-hint">
              {t("export.frameCount", { count: frameCount })}
            </p>
            <div className="export-tag-preset-bar">
              <label className="theme-field export-preset-tag-field">
                <span>{t("export.presetEditTag")}</span>
                <select
                  value={presetEditTag}
                  disabled={disabled}
                  onChange={(e) => setPresetEditTag(e.target.value)}
                >
                  {tagGroups.map((g) => (
                    <option key={g.name} value={g.name}>
                      {g.name} ({g.frameIndices.length})
                    </option>
                  ))}
                </select>
              </label>
              <p className="export-tag-preset-banner">
                {t("export.tagPresetBanner", { tag: presetEditTag })}
                {presetEditTag !== activeTag ?
                  t("export.tagPresetTimeline", { timeline: activeTag })
                : null}
                {presetEditTag !== DEFAULT_FRAME_TAG ?
                  t("export.tagPresetSaved")
                : t("export.tagPresetDefault")}
              </p>
            </div>

            {limits().canSaveProject && (
            <section className="export-section">
              <h3 className="export-section-title">{t("project.title")}</h3>
              <p className="export-section-desc">
                {gcreatSaveFileName
                  ? t("project.descOverwrite", { file: gcreatSaveFileName })
                  : t("project.desc")}
              </p>
              <div className="export-png-actions">
                <button
                  type="button"
                  className="btn primary"
                  disabled={busy}
                  onClick={() => void run(saveProject)}
                >
                  {gcreatSaveFileName
                    ? t("project.saveOverwrite")
                    : t("project.save")}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => void run(saveProjectAs)}
                >
                  {t("project.saveAs")}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => projectInputRef.current?.click()}
                >
                  {t("project.open")}
                </button>
              </div>
              <p className="export-section-note">{t("project.autosaveNote")}</p>
            </section>
            )}

            <div className="theme-divider" />

            <section className="export-section">
              <h3 className="export-section-title">{t("export.pngTitle")}</h3>
              <p className="export-section-desc">
                {pngSaveFileName
                  ? t("export.pngDescOverwrite", {
                      file: pngSaveFileName,
                      frame: currentFrameIndex + 1,
                    })
                  : t("export.pngDesc", { frame: currentFrameIndex + 1 })}
              </p>
              <p className="export-section-note">{t("export.selectionLayerNote")}</p>
              <IndexedExportPreview />
              <div className="export-png-actions">
                <button
                  type="button"
                  className="btn primary"
                  disabled={busy}
                  onClick={() => void run(exportPng)}
                >
                  {pngSaveFileName
                    ? t("export.pngSaveOverwrite")
                    : t("export.pngSave")}
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => void run(exportPngSaveAs)}
                >
                  {t("export.pngSaveAs")}
                </button>
              </div>
              <label className="toggle-chip export-scope-toggle">
                <input
                  type="checkbox"
                  checked={zipUseCurrentTag}
                  onChange={(e) => setZipUseCurrentTag(e.target.checked)}
                  disabled={disabled}
                />
                {t("export.zipUseCurrentTag")}
              </label>
              {zipUseCurrentTag && activeTag !== DEFAULT_FRAME_TAG && (
                <p className="export-section-note">
                  {t("export.zipTagScopeNote", {
                    tag: activeTag,
                    count: zipTagIndices.length,
                  })}
                </p>
              )}
              <button
                type="button"
                className="btn"
                disabled={disabled || zipTagIndices.length === 0}
                onClick={() =>
                  void run(() =>
                    exportAllFramesZip({
                      frameIndices:
                        zipUseCurrentTag ? zipTagIndices : undefined,
                      fileName: suggestedFramesZipName(
                        activeTag,
                        width,
                        height,
                        zipUseCurrentTag,
                      ),
                    }),
                  )
                }
              >
                {t("export.framesZipButton")}
              </button>
            </section>

            <div className="theme-divider" />

            <section className="export-section">
              <h3 className="export-section-title">{t("export.gifTitle")}</h3>
              <p className="export-section-desc">
                {t("export.gifDesc", { fps: exportFps })}
              </p>
              <label className="toggle-chip export-scope-toggle">
                <input
                  type="checkbox"
                  checked={gifUseCurrentTag}
                  onChange={(e) => setGifUseCurrentTag(e.target.checked)}
                  disabled={disabled}
                />
                {t("export.gifUseCurrentTag")}
              </label>
              {gifUseCurrentTag && activeTag !== DEFAULT_FRAME_TAG && (
                <p className="export-section-note">
                  {t("export.gifTagScopeNote", {
                    tag: activeTag,
                    count: gifTagIndices.length,
                    from: gifTagIndices[0] + 1,
                    to: gifTagIndices[gifTagIndices.length - 1] + 1,
                  })}
                </p>
              )}
              <div className="export-range-row">
                <label className="theme-field export-range-field">
                  <span>{t("export.gifFrameFrom")}</span>
                  <input
                    type="number"
                    min={1}
                    max={maxFrame}
                    value={gifStart}
                    disabled={disabled || gifUseCurrentTag}
                    onChange={(e) =>
                      setGifStart(
                        Math.max(1, Math.min(maxFrame, +e.target.value || 1)),
                      )
                    }
                  />
                </label>
                <label className="theme-field export-range-field">
                  <span>{t("export.gifFrameTo")}</span>
                  <input
                    type="number"
                    min={1}
                    max={maxFrame}
                    value={gifEnd}
                    disabled={disabled || gifUseCurrentTag}
                    onChange={(e) =>
                      setGifEnd(
                        Math.max(1, Math.min(maxFrame, +e.target.value || 1)),
                      )
                    }
                  />
                </label>
              </div>
              <label className="theme-field">
                <span>{t("export.gifLoop")}</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={gifLoop}
                  disabled={disabled}
                  onChange={(e) =>
                    setGifLoop(Math.max(0, Math.min(255, +e.target.value || 0)))
                  }
                />
                <span className="theme-value export-loop-hint">
                  {gifLoop === 0
                    ? t("export.gifLoopInfinite")
                    : t("export.gifLoopCount", { count: gifLoop })}
                </span>
              </label>
              <button
                type="button"
                className="btn primary"
                disabled={gifDisabled}
                onClick={() =>
                  void run(() =>
                    exportGif({
                      ...(gifUseCurrentTag ?
                        { frameIndices: gifTagIndices }
                      : {
                          frameStart: gifStart - 1,
                          frameEnd: gifEnd - 1,
                        }),
                      repeat: gifLoop,
                      fps: exportFps,
                      fileName: suggestedGifFileName(
                        activeTag,
                        gifUseCurrentTag,
                      ),
                    }),
                  )
                }
              >
                {t("export.gifButton")}
              </button>
            </section>

            <div className="theme-divider" />

            <section className="export-section">
              <h3 className="export-section-title">
                {t("export.spriteSheetTitle")}
              </h3>
              <p className="export-section-desc">
                {t("export.spriteSheetDesc")}
              </p>
              <label className="toggle-chip export-scope-toggle">
                <input
                  type="checkbox"
                  checked={spriteUseCurrentTag}
                  onChange={(e) => setSpriteUseCurrentTag(e.target.checked)}
                  disabled={disabled}
                />
                {t("export.spriteUseCurrentTag")}
              </label>
              {spriteUseCurrentTag && activeTag !== DEFAULT_FRAME_TAG && (
                <p className="export-section-note">
                  {t("export.spriteTagScopeNote", {
                    tag: activeTag,
                    count: spriteTagIndices.length,
                  })}
                </p>
              )}

              <label className="theme-field">
                <span>{t("export.spriteLayout")}</span>
                <select
                  value={layout}
                  onChange={(e) =>
                    setLayout(e.target.value as SpriteSheetLayout)
                  }
                  disabled={disabled}
                >
                  <option value="horizontal">
                    {t("export.spriteLayoutHorizontal")}
                  </option>
                  <option value="vertical">
                    {t("export.spriteLayoutVertical")}
                  </option>
                  <option value="grid">{t("export.spriteLayoutGrid")}</option>
                </select>
              </label>

              {layout === "grid" && (
                <label className="theme-field">
                  <span>{t("export.spriteGridColumns")}</span>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    value={gridColumns}
                    disabled={disabled}
                    onChange={(e) =>
                      setGridColumns(Math.max(0, Math.min(64, +e.target.value || 0)))
                    }
                  />
                  <span className="theme-value">
                    {gridColumns <= 0
                      ? t("export.spriteGridColumnsAuto")
                      : t("export.spriteGridColumnsValue", {
                          count: gridColumns,
                        })}
                  </span>
                </label>
              )}

              <label className="theme-field">
                <span>{t("export.spritePadding")}</span>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={1}
                  value={padding}
                  onChange={(e) => setPadding(+e.target.value)}
                  disabled={disabled}
                />
                <span className="theme-value">{padding}px</span>
              </label>

              <label className="toggle-chip export-meta-toggle">
                <input
                  type="checkbox"
                  checked={includeMetadata}
                  onChange={(e) => setIncludeMetadata(e.target.checked)}
                  disabled={disabled}
                />
                {t("export.spriteIncludeJson")}
              </label>

              {includeMetadata && (
                <div className="export-game-options">
                  <p className="export-section-note">
                    {t("export.gameExportNote")}
                  </p>
                  <label className="toggle-chip">
                    <input
                      type="checkbox"
                      checked={exportGodot}
                      onChange={(e) => setExportGodot(e.target.checked)}
                      disabled={disabled}
                    />
                    {t("export.gameGodot")}
                  </label>
                  <label className="toggle-chip">
                    <input
                      type="checkbox"
                      checked={exportUnity}
                      onChange={(e) => setExportUnity(e.target.checked)}
                      disabled={disabled}
                    />
                    {t("export.gameUnity")}
                  </label>
                  <label className="toggle-chip">
                    <input
                      type="checkbox"
                      checked={exportAseprite}
                      onChange={(e) => setExportAseprite(e.target.checked)}
                      disabled={disabled}
                    />
                    {t("export.gameAseprite")}
                  </label>
                  {exportUnity && (
                    <label className="theme-field">
                      <span>{t("export.unityPpu")}</span>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={unityPpu}
                        disabled={disabled}
                        onChange={(e) =>
                          setUnityPpu(
                            Math.max(1, Math.min(1000, +e.target.value || 100)),
                          )
                        }
                      />
                    </label>
                  )}
                </div>
              )}

              <button
                type="button"
                className="btn"
                disabled={disabled || spriteTagIndices.length === 0}
                onClick={() =>
                  void run(() =>
                    exportSpriteSheet({
                      layout,
                      padding,
                      includeMetadata,
                      gridColumns: gridColumns > 0 ? gridColumns : undefined,
                      fps: exportFps,
                      frameIndices:
                        spriteUseCurrentTag ? spriteTagIndices : undefined,
                      gameExport:
                        includeMetadata &&
                        (exportGodot || exportUnity || exportAseprite)
                          ? {
                              godot: exportGodot,
                              unity: exportUnity,
                              aseprite: exportAseprite,
                              pixelsPerUnit: unityPpu,
                            }
                          : undefined,
                    }),
                  )
                }
              >
                {t("export.spriteSheetButton")}
              </button>

              <button
                type="button"
                className="btn primary"
                disabled={disabled || spriteTagIndices.length === 0}
                onClick={() =>
                  void run(() =>
                    exportSpriteSheetBundle({
                      layout,
                      padding,
                      includeMetadata,
                      gridColumns: gridColumns > 0 ? gridColumns : undefined,
                      fps: exportFps,
                      frameIndices:
                        spriteUseCurrentTag ? spriteTagIndices : undefined,
                      bundleFileName: suggestedSpriteBundleName(
                        activeTag,
                        spriteUseCurrentTag,
                      ),
                      gameExport:
                        includeMetadata &&
                        (exportGodot || exportUnity || exportAseprite)
                          ? {
                              godot: exportGodot,
                              unity: exportUnity,
                              aseprite: exportAseprite,
                              pixelsPerUnit: unityPpu,
                            }
                          : undefined,
                    }),
                  )
                }
              >
                {t("export.spriteBundleButton")}
              </button>
              <p className="export-section-note">{t("export.spriteBundleNote")}</p>
            </section>

            <div className="theme-divider" />

            {limits().canAllTagsZip && (
            <section className="export-section">
              <h3 className="export-section-title">
                {t("export.allTagsTitle")}
              </h3>
              <p className="export-section-desc">{t("export.allTagsDesc")}</p>
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={batchGif}
                  onChange={(e) => setBatchGif(e.target.checked)}
                  disabled={disabled}
                />
                {t("export.allTagsIncludeGif")}
              </label>
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={batchSprite}
                  onChange={(e) => setBatchSprite(e.target.checked)}
                  disabled={disabled}
                />
                {t("export.allTagsIncludeSprite")}
              </label>
              <p className="export-section-note">
                {t("export.allTagsNote", { count: tagGroups.length })}
              </p>
              <button
                type="button"
                className="btn primary"
                disabled={
                  disabled ||
                  tagGroups.length === 0 ||
                  (!batchGif && !batchSprite)
                }
                onClick={() =>
                  void run(() =>
                    exportAllTagsBundle({
                      includeGif: batchGif,
                      includeSpriteBundle: batchSprite,
                    }),
                  )
                }
              >
                {t("export.allTagsButton")}
              </button>
            </section>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
