import { useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { featureEnabled } from "../lib/featureGate";
import { notifyError } from "../lib/notify";
import { FLOAT_PANEL_DRAG_IGNORE } from "../lib/floatPanelDrag";
import { floatPanelDefaults } from "../lib/floatPanelLayout";
import { usePanelDrag } from "../hooks/usePanelDrag";
import { usePanelResize } from "../hooks/usePanelResize";
import { FloatPanelDragHeader } from "./FloatPanelDragHeader";
import { FloatPanelResizeHandle } from "./FloatPanelResizeHandle";
import { useEditorStore } from "../store/editorStore";
import { LayerPreviewThumb } from "./LayerPreviewThumb";
import { getLayerDisplayName, normalizeLayer } from "../lib/layerName";
import { LAYER_BLEND_MODES } from "../lib/layerBlend";
import type { LayerBlendMode } from "../types";
import type { TranslationKey } from "../i18n/types";
import { IconLayers, IconPlus, IconTrash } from "./icons";

function blendLabelKey(mode: LayerBlendMode): TranslationKey {
  return `layers.blend.${mode}` as TranslationKey;
}

const LAYER_DRAG_MIME = "application/x-dotcreater-layer-id";

function allowLayerDrop(e: React.DragEvent) {
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = "move";
}

function readDraggedLayerId(
  e: React.DragEvent,
  fallback: string | null,
): string | null {
  return (
    e.dataTransfer.getData(LAYER_DRAG_MIME) ||
    e.dataTransfer.getData("text/plain") ||
    fallback
  );
}

function isLayerDragEvent(e: React.DragEvent): boolean {
  const types = [...e.dataTransfer.types];
  return (
    types.includes(LAYER_DRAG_MIME) ||
    types.includes("text/plain")
  );
}

export function LayersPanel() {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const position = useEditorStore((s) => s.layersPanelPosition);
  const setLayersPanelPosition = useEditorStore((s) => s.setLayersPanelPosition);
  const resetLayersPanelPosition = useEditorStore((s) => s.resetLayersPanelPosition);

  const { positionStyle, onCaptionPointerDown } = usePanelDrag(
    panelRef,
    {
      position,
      setPosition: setLayersPanelPosition,
      resetPosition: resetLayersPanelPosition,
    },
    floatPanelDefaults.layers(),
    { ignoreSelector: FLOAT_PANEL_DRAG_IGNORE },
  );

  const layersPanelSize = useEditorStore((s) => s.layersPanelSize);
  const setLayersPanelSize = useEditorStore((s) => s.setLayersPanelSize);

  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const resizeLimits = {
    minWidth: 220,
    minHeight: 320,
    maxWidth: Math.floor(vw * 0.55),
    maxHeight: Math.floor(vh * 0.85),
  };

  const { sizeStyle, onResizePointerDown } = usePanelResize(
    panelRef,
    {
      size: layersPanelSize,
      setSize: setLayersPanelSize,
      setPosition: setLayersPanelPosition,
      position,
    },
    resizeLimits,
  );

  const panelStyle = {
    ...positionStyle,
    ...sizeStyle,
    right: "auto",
    bottom: "auto",
  };

  const project = useEditorStore((s) => s.project);
  const setActiveLayer = useEditorStore((s) => s.setActiveLayer);
  const addLayer = useEditorStore((s) => s.addLayer);
  const deleteLayer = useEditorStore((s) => s.deleteLayer);
  const toggleLayerVisibility = useEditorStore((s) => s.toggleLayerVisibility);
  const toggleLayerOnionSkin = useEditorStore((s) => s.toggleLayerOnionSkin);
  const toggleLayerReference = useEditorStore((s) => s.toggleLayerReference);
  const importPngAsReferenceLayer = useEditorStore(
    (s) => s.importPngAsReferenceLayer,
  );
  const applyReferenceLayerToAllFrames = useEditorStore(
    (s) => s.applyReferenceLayerToAllFrames,
  );
  const syncPartLayerToAllFrames = useEditorStore(
    (s) => s.syncPartLayerToAllFrames,
  );
  const setLayerOpacity = useEditorStore((s) => s.setLayerOpacity);
  const moveLayer = useEditorStore((s) => s.moveLayer);
  const reorderLayer = useEditorStore((s) => s.reorderLayer);
  const renameLayer = useEditorStore((s) => s.renameLayer);
  const setLayerBlendMode = useEditorStore((s) => s.setLayerBlendMode);
  const mergeLayerDown = useEditorStore((s) => s.mergeLayerDown);
  const flattenLayers = useEditorStore((s) => s.flattenLayers);

  const refFileInput = useRef<HTMLInputElement>(null);
  const [draggingLayerId, setDraggingLayerId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const draggingLayerIdRef = useRef<string | null>(null);

  const frame = project.frames[project.currentFrameIndex];
  const layers = [...frame.layers].reverse();
  const activeStackIndex = frame.layers.findIndex(
    (l) => l.id === project.activeLayerId,
  );
  const canMergeDown = activeStackIndex > 0;
  const canFlatten = frame.layers.length > 1;

  const handleDropOn = (targetLayerId: string, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const draggedId = readDraggedLayerId(e, draggingLayerIdRef.current);
    if (!draggedId || draggedId === targetLayerId) return;

    const targetIndex = layers.findIndex((l) => l.id === targetLayerId);
    if (targetIndex < 0) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const insertAfter = e.clientY > rect.top + rect.height / 2;
    let toIndex = targetIndex + (insertAfter ? 1 : 0);
    const fromIndex = layers.findIndex((l) => l.id === draggedId);
    if (fromIndex >= 0 && fromIndex < toIndex) toIndex -= 1;

    reorderLayer(draggedId, Math.max(0, toIndex));
    draggingLayerIdRef.current = null;
    setDraggingLayerId(null);
    setDropTargetId(null);
  };

  const onReferenceFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await importPngAsReferenceLayer(file);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleListDragOver = (e: React.DragEvent) => {
    if (!isLayerDragEvent(e)) return;
    allowLayerDrop(e);
  };

  const handleItemDragOver = (layerId: string, e: React.DragEvent) => {
    if (!isLayerDragEvent(e)) return;
    allowLayerDrop(e);
    const draggedId = draggingLayerIdRef.current;
    if (draggedId && draggedId !== layerId) {
      setDropTargetId(layerId);
    }
  };

  return (
    <section
      ref={panelRef}
      className="layers-float-panel canvas-float-panel layers-float-panel-resizable"
      style={panelStyle}
      data-float-panel="layers"
      aria-label={t("layers.title")}
    >
      <FloatPanelDragHeader
        className="layers-panel-header"
        icon={<IconLayers />}
        title={<h2 className="layers-panel-title">{t("layers.title")}</h2>}
        onPointerDown={onCaptionPointerDown}
        actions={
          <div className="layers-panel-actions">
            <button
              type="button"
              className="layers-panel-icon-btn"
              onClick={addLayer}
              title={t("layers.add")}
              aria-label={t("layers.add")}
            >
              <IconPlus />
            </button>
            <button
              type="button"
              className="layers-panel-icon-btn"
              onClick={deleteLayer}
              title={t("layers.remove")}
              aria-label={t("layers.remove")}
            >
              <IconTrash />
            </button>
            <button
              type="button"
              className="layers-panel-icon-btn"
              onClick={() => refFileInput.current?.click()}
              title={t("layers.referenceImport")}
              aria-label={t("layers.referenceImport")}
            >
              ⊞
            </button>
          </div>
        }
      />

      <input
        ref={refFileInput}
        type="file"
        accept="image/png,image/webp,image/gif,image/jpeg,image/*"
        hidden
        onChange={onReferenceFile}
      />

      <ul
        className="layer-list"
        onDragOver={handleListDragOver}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setDropTargetId(null);
          }
        }}
      >
        {layers.map((layer, displayIndex) => {
          const active = layer.id === project.activeLayerId;
          const isDragging = draggingLayerId === layer.id;
          const isDropTarget = dropTargetId === layer.id && draggingLayerId !== layer.id;
          const displayName = getLayerDisplayName(layer, t);

          return (
            <li
              key={layer.id}
              className={`layer-list-item ${isDragging ? "is-dragging" : ""} ${isDropTarget ? "is-drop-target" : ""}`}
              onDragOverCapture={(e) => handleItemDragOver(layer.id, e)}
              onDrop={(e) => handleDropOn(layer.id, e)}
            >
              <article
                className={`layer-card ${active ? "active" : ""} ${!layer.visible ? "hidden-layer" : ""} ${layer.reference ? "is-reference" : ""}`}
                onDragStartCapture={(e) => {
                  if (!(e.target as HTMLElement).closest(".layer-drag-handle")) {
                    e.preventDefault();
                  }
                }}
              >
                <span
                  className="layer-drag-handle"
                  draggable
                  title={t("layers.dragReorder")}
                  aria-label={t("layers.reorderAria", { name: displayName })}
                  onDragStart={(e) => {
                    e.stopPropagation();
                    draggingLayerIdRef.current = layer.id;
                    setDraggingLayerId(layer.id);
                    e.dataTransfer.setData(LAYER_DRAG_MIME, layer.id);
                    e.dataTransfer.setData("text/plain", layer.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => {
                    draggingLayerIdRef.current = null;
                    setDraggingLayerId(null);
                    setDropTargetId(null);
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  ⠿
                </span>

                <button
                  type="button"
                  className="layer-card-select"
                  onClick={() => setActiveLayer(layer.id)}
                  aria-pressed={active}
                  aria-label={t("layers.selectAria", { name: displayName })}
                >
                  <LayerPreviewThumb
                    layerId={layer.id}
                    canvasWidth={project.width}
                    canvasHeight={project.height}
                    dimmed={!layer.visible}
                  />
                </button>

                <div className="layer-card-body">
                  <div className="layer-card-top">
                    <button
                      type="button"
                      className={`layer-eye ${layer.visible ? "on" : ""}`}
                      onClick={() => toggleLayerVisibility(layer.id)}
                      title={layer.visible ? t("common.hide") : t("common.show")}
                      aria-label={layer.visible ? t("common.hide") : t("common.show")}
                    >
                      {layer.visible ? "◉" : "○"}
                    </button>
                    <button
                      type="button"
                      className={`layer-onion ${layer.onionSkin !== false ? "on" : ""}`}
                      onClick={() => toggleLayerOnionSkin(layer.id)}
                      title={
                        layer.onionSkin !== false
                          ? t("layers.onionOn")
                          : t("layers.onionOff")
                      }
                      aria-label={
                        layer.onionSkin !== false
                          ? t("layers.onionOn")
                          : t("layers.onionOff")
                      }
                    >
                      ◎
                    </button>
                    <button
                      type="button"
                      className={`layer-ref ${layer.reference ? "on" : ""}`}
                      onClick={() => toggleLayerReference(layer.id)}
                      title={
                        layer.reference
                          ? t("layers.referenceOn")
                          : t("layers.referenceOff")
                      }
                      aria-label={
                        layer.reference
                          ? t("layers.referenceOn")
                          : t("layers.referenceOff")
                      }
                    >
                      ⊞
                    </button>
                    <input
                      className="layer-name"
                      value={displayName}
                      onChange={(e) => renameLayer(layer.id, e.target.value)}
                      onFocus={() => {
                        setActiveLayer(layer.id);
                        if (!normalizeLayer(layer).nameCustomized) {
                          renameLayer(layer.id, displayName);
                        }
                      }}
                      aria-label={t("layers.nameAria")}
                    />
                    <div className="layer-move">
                      <button
                        type="button"
                        onClick={() => moveLayer(layer.id, 1)}
                        title={t("layers.bringFront")}
                        aria-label={t("layers.bringFront")}
                        disabled={displayIndex === 0}
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLayer(layer.id, -1)}
                        title={t("layers.sendBack")}
                        aria-label={t("layers.sendBack")}
                        disabled={displayIndex === layers.length - 1}
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                  <label className="layer-opacity-row">
                    <span className="layer-opacity-label">{t("common.opacity")}</span>
                    <input
                      type="range"
                      className="layer-opacity"
                      min={0}
                      max={1}
                      step={0.05}
                      value={layer.opacity}
                      onChange={(e) =>
                        setLayerOpacity(layer.id, parseFloat(e.target.value))
                      }
                    />
                    <span className="layer-opacity-value mono">
                      {Math.round(layer.opacity * 100)}%
                    </span>
                  </label>
                  <label className="layer-blend-row">
                    <span className="layer-opacity-label">{t("layers.blendMode")}</span>
                    <select
                      className="layer-blend-select"
                      value={layer.blendMode ?? "normal"}
                      onChange={(e) =>
                        setLayerBlendMode(
                          layer.id,
                          e.target.value as LayerBlendMode,
                        )
                      }
                      onClick={(e) => e.stopPropagation()}
                    >
                      {LAYER_BLEND_MODES.map((mode) => (
                        <option key={mode} value={mode}>
                          {t(blendLabelKey(mode))}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      {layers.some((l) => l.id === project.activeLayerId && l.reference) && (
        <button
          type="button"
          className="layers-compose-btn full-width"
          onClick={() => applyReferenceLayerToAllFrames()}
        >
          {t("layers.referenceApplyAll")}
        </button>
      )}
      <div className="layers-compose-actions">
        <button
          type="button"
          className="layers-compose-btn"
          disabled={!canMergeDown}
          onClick={mergeLayerDown}
          title={t("layers.mergeDownTitle")}
        >
          {t("layers.mergeDown")}
        </button>
        <button
          type="button"
          className="layers-compose-btn"
          disabled={!canFlatten}
          onClick={flattenLayers}
          title={t("layers.flattenTitle")}
        >
          {t("layers.flatten")}
        </button>
        {featureEnabled("partSyncAll") && (
          <button
            type="button"
            className="layers-compose-btn"
            onClick={() => syncPartLayerToAllFrames()}
            title={t("layers.partSyncTitle")}
          >
            {t("layers.partSync")}
          </button>
        )}
      </div>
      <FloatPanelResizeHandle onPointerDown={onResizePointerDown} />
      <p className="layers-panel-hint">{t("layers.panelHint")}</p>
    </section>
  );
}
