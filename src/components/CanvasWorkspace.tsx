import { useCallback, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { CanvasActiveColorPreview } from "./CanvasActiveColorPreview";
import { ColorPaletteFloatingPanel } from "./ColorPaletteFloatingPanel";
import { LayersPanel } from "./LayersPanel";
import { UiThemeFloatingPanel } from "./UiThemeFloatingPanel";
import { CanvasHud } from "./CanvasHud";
import { AiCorrectionPanel } from "./AiCorrectionPanel";
import { CanvasPreview100 } from "./CanvasPreview100";
import { CanvasRulerOverlay } from "./CanvasRulerOverlay";
import { CanvasViewport } from "./CanvasViewport";
import { PixelCanvas } from "./PixelCanvas";
import { useTranslation } from "../hooks/useTranslation";
import { notifyError } from "../lib/notify";
import { useEditorStore } from "../store/editorStore";
import { useUiThemeStore } from "../store/uiThemeStore";
import type { BackdropFit } from "../types/uiTheme";

function backdropStyles(image: string, fit: BackdropFit): CSSProperties {
  const base: CSSProperties = {
    backgroundImage: `url(${image})`,
  };
  switch (fit) {
    case "cover":
      return {
        ...base,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
    case "stretch":
      return {
        ...base,
        backgroundSize: "100% 100%",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
    case "tile":
      return {
        ...base,
        backgroundSize: "auto",
        backgroundPosition: "top left",
        backgroundRepeat: "repeat",
      };
    case "contain":
    default:
      return {
        ...base,
        backgroundSize: "contain",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
  }
}

function pickImageFile(dt: DataTransfer): File | null {
  const items = [...dt.items];
  for (const item of items) {
    if (item.kind === "file") {
      const file = item.getAsFile();
      if (file?.type.startsWith("image/")) return file;
    }
  }
  for (const file of [...dt.files]) {
    if (file.type.startsWith("image/")) return file;
  }
  return null;
}

export function CanvasWorkspace() {
  const { t } = useTranslation();
  const centerRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const theme = useUiThemeStore((s) => s.theme);
  const importPngToActiveLayer = useEditorStore((s) => s.importPngToActiveLayer);
  const [dragOver, setDragOver] = useState(false);

  const showBg =
    theme.showBackdrop && theme.backdropImage && theme.backdropOpacity > 0;

  const importFile = useCallback(
    async (file: File) => {
      try {
        await importPngToActiveLayer(file);
      } catch (err) {
        notifyError(err);
      }
    },
    [importPngToActiveLayer],
  );

  const onDragEnter = (e: DragEvent) => {
    e.preventDefault();
    if (pickImageFile(e.dataTransfer)) setDragOver(true);
  };

  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (pickImageFile(e.dataTransfer)) setDragOver(true);
  };

  const onDragLeave = (e: DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDragOver(false);
  };

  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = pickImageFile(e.dataTransfer);
    if (file) await importFile(file);
  };

  return (
    <div
      ref={centerRef}
      className={`editor-center ${dragOver ? "drag-over" : ""}`}
      style={{ backgroundColor: "var(--bg-deep)" }}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {showBg && theme.backdropImage && (
        <div
          className="canvas-backdrop"
          style={{
            ...backdropStyles(theme.backdropImage, theme.backdropFit),
            opacity: theme.backdropOpacity,
          }}
          aria-hidden
        />
      )}

      {dragOver && (
        <div className="drop-overlay" aria-hidden>
          <div className="drop-overlay-inner">
            <span className="drop-icon">↓</span>
            <p>{t("canvas.dropImage")}</p>
            <span className="drop-hint">{t("canvas.dropHint")}</span>
          </div>
        </div>
      )}

      <CanvasHud />
      <CanvasActiveColorPreview />
      <ColorPaletteFloatingPanel />
      <LayersPanel />
      <UiThemeFloatingPanel />
      <CanvasPreview100 />
      <AiCorrectionPanel />
      <CanvasViewport shellRef={shellRef} viewportRef={viewportRef}>
        <PixelCanvas />
      </CanvasViewport>
      <CanvasRulerOverlay shellRef={shellRef} viewportRef={viewportRef} />
    </div>
  );
}
