import { useCallback, useRef, useState } from "react";
import { ExportModal } from "./ExportModal";
import logoAnime01 from "../../logo_anime/logo_anime01.png";
import { useTranslation } from "../hooks/useTranslation";
import { notifyError } from "../lib/notify";
import { featureEnabled } from "../lib/featureGate";
import { useEditorStore } from "../store/editorStore";
import { useUiThemeStore } from "../store/uiThemeStore";
import { AiCorrectionToggle } from "./AiCorrectionPanel";
import { SettingsIcon } from "./SettingsIcon";
import { ExportMenuIcon } from "./ExportMenuIcon";
import { FloatPanelRestoreButton } from "./FloatPanelRestoreButton";
import { ResizeCanvasModal } from "./ResizeCanvasModal";
import {
  IconCenterCanvas,
  IconFlipH,
  IconFlipV,
  IconGrid,
  IconImport,
  IconNew,
  IconRedo,
  IconRulerX,
  IconRulerY,
  IconUndo,
  IconZoomIn,
  IconZoomOut,
} from "./icons";

interface TopBarProps {
  onNewProject: () => void;
  onAiGenerate?: () => void;
}

export function TopBar({ onNewProject, onAiGenerate }: TopBarProps) {
  const { t } = useTranslation();
  const [resizeOpen, setResizeOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [resizeChipBlocked, setResizeChipBlocked] = useState(false);
  const resizeDismissLock = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const openResizeModal = useCallback(() => {
    if (performance.now() < resizeDismissLock.current) return;
    setResizeOpen(true);
  }, []);

  const closeResizeModal = useCallback(() => {
    resizeDismissLock.current = performance.now() + 500;
    setResizeOpen(false);
    setResizeChipBlocked(true);
    window.setTimeout(() => setResizeChipBlocked(false), 500);
  }, []);
  const canvasWidth = useEditorStore((s) => s.project.width);
  const canvasHeight = useEditorStore((s) => s.project.height);
  const colorMode = useEditorStore((s) => s.project.colorMode);
  const currentFrameIndex = useEditorStore((s) => s.project.currentFrameIndex);
  const frameCount = useEditorStore((s) => s.project.frames.length);
  const isDirty = useEditorStore(
    (s) => s.historyIndex > s.savedHistoryIndex,
  );
  const tool = useEditorStore((s) => s.tool);
  const zoom = useEditorStore((s) => s.zoom);
  const nudgeZoom = useEditorStore((s) => s.nudgeZoom);
  const fitCanvasToView = useEditorStore((s) => s.fitCanvasToView);
  const showGrid = useEditorStore((s) => s.showGrid);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const showRulerX = useEditorStore((s) => s.showRulerX);
  const showRulerY = useEditorStore((s) => s.showRulerY);
  const toggleRulerX = useEditorStore((s) => s.toggleRulerX);
  const toggleRulerY = useEditorStore((s) => s.toggleRulerY);
  const flipViewH = useEditorStore((s) => s.flipViewH);
  const flipViewV = useEditorStore((s) => s.flipViewV);
  const toggleFlipH = useEditorStore((s) => s.toggleFlipH);
  const toggleFlipV = useEditorStore((s) => s.toggleFlipV);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const importPngToActiveLayer = useEditorStore((s) => s.importPngToActiveLayer);
  const openPopoutPreview = useEditorStore((s) => s.openPopoutPreview);
  const gcreatSaveFileName = useEditorStore((s) => s.gcreatSaveFileName);
  const appearanceOpen = useUiThemeStore((s) => s.appearanceOpen);
  const toggleAppearancePanel = useUiThemeStore((s) => s.toggleAppearancePanel);
  const toggleShortcutsHelp = useUiThemeStore((s) => s.toggleShortcutsHelp);

  const zoomLabel =
    zoom >= 1
      ? Number.isInteger(zoom)
        ? `${zoom}`
        : zoom.toFixed(1)
      : zoom.toFixed(2);
  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await importPngToActiveLayer(file);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <header className="top-bar">
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/webp,image/gif,image/jpeg,image/*"
        hidden
        onChange={onImportFile}
      />

      <div className="top-bar-brand" aria-label="G.creater">
        <img
          src={logoAnime01}
          alt=""
          className="brand-logo"
          width={40}
          height={40}
        />
        <span className="brand-name">
          <span className="brand-name-accent">G</span>.creater
          {isDirty ? (
            <span
              className="unsaved-dot"
              title={t("topBar.unsaved")}
              aria-label={t("topBar.unsaved")}
            />
          ) : null}
        </span>
      </div>

      {resizeOpen ? <ResizeCanvasModal onClose={closeResizeModal} /> : null}
      <ExportModal open={exportOpen} onClose={() => setExportOpen(false)} />

      <div className="top-bar-chips">
        <button
          type="button"
          className={`chip mono chip-btn${resizeOpen || resizeChipBlocked ? " chip-btn-blocked" : ""}`}
          onClick={openResizeModal}
          title={t("topBar.resizeCanvas")}
          aria-disabled={resizeOpen || resizeChipBlocked}
        >
          {canvasWidth}×{canvasHeight}
        </button>
        <span className="chip">
          F{currentFrameIndex + 1}/{frameCount}
        </span>
        <span
          className="chip mono"
          title={t("topBar.colorMode")}
        >
          {colorMode === "indexed" ? "IDX" : "RGBA"}
        </span>
        <span className="chip accent">{tool}</span>
      </div>

      <div className="top-bar-tools">
        <div className="zoom-cluster" role="group" aria-label={t("topBar.zoom")}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => nudgeZoom(-1)}
            aria-label={t("topBar.zoomOut")}
          >
            <IconZoomOut />
          </button>
          <span className="zoom-value">{zoomLabel}×</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => nudgeZoom(1)}
            aria-label={t("topBar.zoomIn")}
          >
            <IconZoomIn />
          </button>
          <span className="zoom-cluster-divider" aria-hidden />
          <button
            type="button"
            className="icon-btn"
            onClick={() => fitCanvasToView()}
            title={t("topBar.fitCanvas")}
            aria-label={t("topBar.fitCanvas")}
          >
            <IconCenterCanvas />
          </button>
        </div>

        <span className="vdivider" />

        <button
          type="button"
          className={`icon-btn ${showGrid ? "active" : ""}`}
          onClick={toggleGrid}
          title={t("topBar.grid")}
        >
          <IconGrid />
        </button>
        <button
          type="button"
          className={`icon-btn icon-btn-ruler ${showRulerX ? "active" : ""}`}
          onClick={toggleRulerX}
          title={t("topBar.rulerX")}
          aria-label={t("topBar.rulerX")}
        >
          <IconRulerX />
        </button>
        <button
          type="button"
          className={`icon-btn icon-btn-ruler ${showRulerY ? "active" : ""}`}
          onClick={toggleRulerY}
          title={t("topBar.rulerY")}
          aria-label={t("topBar.rulerY")}
        >
          <IconRulerY />
        </button>
        <button
          type="button"
          className={`icon-btn ${flipViewH ? "active" : ""}`}
          onClick={toggleFlipH}
          title={t("topBar.flipViewH")}
        >
          <IconFlipH />
        </button>
        <button
          type="button"
          className={`icon-btn ${flipViewV ? "active" : ""}`}
          onClick={toggleFlipV}
          title={t("topBar.flipViewV")}
        >
          <IconFlipV />
        </button>

        <span className="vdivider" />

        <button
          type="button"
          className="icon-btn"
          onClick={onNewProject}
          title={t("topBar.newCanvas")}
          aria-label={t("common.new")}
        >
          <IconNew />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => fileRef.current?.click()}
          title={t("topBar.importImage")}
          aria-label={t("common.import")}
        >
          <IconImport />
        </button>
        <button type="button" className="icon-btn" onClick={undo} title={t("topBar.undo")}>
          <IconUndo />
        </button>
        <button type="button" className="icon-btn" onClick={redo} title={t("topBar.redo")}>
          <IconRedo />
        </button>
        <span className="vdivider" />
        <FloatPanelRestoreButton />
        <span className="vdivider" />
        <AiCorrectionToggle />
        {onAiGenerate && featureEnabled("aiGenerate") && (
          <button
            type="button"
            className="btn ghost top-bar-ai-gen"
            onClick={onAiGenerate}
            title={t("topBar.aiGenerate")}
          >
            {t("topBar.aiGenerateShort")}
          </button>
        )}
        {featureEnabled("popoutPreview") && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => openPopoutPreview()}
            title={t("topBar.popoutPreview")}
          >
            {t("topBar.popoutPreviewShort")}
          </button>
        )}
      </div>

      <div className="top-bar-actions">
        <button
          type="button"
          className="btn primary"
          onClick={() => setExportOpen(true)}
          title={
            gcreatSaveFileName
              ? t("topBar.exportMenuWithFile", { file: gcreatSaveFileName })
              : t("topBar.exportMenu")
          }
          aria-label={t("topBar.exportMenu")}
        >
          <ExportMenuIcon />
          {t("export.short")}
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={toggleShortcutsHelp}
          title={t("topBar.help")}
          aria-label={t("topBar.help")}
        >
          ?
        </button>
        <button
          type="button"
          className={`btn primary${appearanceOpen ? " active" : ""}`}
          onClick={toggleAppearancePanel}
          title={t("topBar.uiTheme")}
          aria-label={t("topBar.uiTheme")}
          aria-pressed={appearanceOpen}
        >
          <SettingsIcon active className="settings-icon-topbar" />
          {t("theme.short")}
        </button>
      </div>
    </header>
  );
}
