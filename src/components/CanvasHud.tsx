import { useState } from "react";
import { AiCorrectionSuggestions } from "./AiCorrectionSuggestions";
import { PenOptionsHud } from "./PenOptionsHud";
import { TilePreviewModal } from "./TilePreviewModal";
import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore } from "../store/editorStore";

export function CanvasHud() {
  const { t } = useTranslation();
  const selection = useEditorStore((s) => s.selection);
  const tileEdgeHighlight = useEditorStore((s) => s.tileEdgeHighlight);
  const toggleTileEdgeHighlight = useEditorStore((s) => s.toggleTileEdgeHighlight);
  const checkTileSeam = useEditorStore((s) => s.checkTileSeam);
  const applyTileSeamFix = useEditorStore((s) => s.applyTileSeamFix);
  const [tilePreviewOpen, setTilePreviewOpen] = useState(false);

  return (
    <div className="canvas-hud">
      <AiCorrectionSuggestions />
      <PenOptionsHud />
      <div className="hud-pill-row tile-hud">
        <button
          type="button"
          className={`hud-pill hud-pill-btn ${tileEdgeHighlight ? "active" : ""}`}
          title={t("tile.edgeTitle")}
          onClick={() => toggleTileEdgeHighlight()}
        >
          {t("tile.edgeLabel")}
        </button>
        <button
          type="button"
          className="hud-pill hud-pill-btn"
          title={t("tile.checkTitle")}
          onClick={() => checkTileSeam()}
        >
          {t("tile.checkLabel")}
        </button>
        <button
          type="button"
          className="hud-pill hud-pill-btn hud-pill-accent"
          title={t("tile.fixTitle")}
          onClick={() => applyTileSeamFix()}
        >
          {t("tile.fixLabel")}
        </button>
        <button
          type="button"
          className="hud-pill hud-pill-btn"
          title={t("tile.previewTitle")}
          onClick={() => setTilePreviewOpen(true)}
        >
          {t("tile.previewLabel")}
        </button>
      </div>
      <TilePreviewModal
        open={tilePreviewOpen}
        onClose={() => setTilePreviewOpen(false)}
      />
      {selection?.pixels && (
        <div className="hud-pill-row">
          <span className="hud-pill hud-selection">
            {t("canvas.hudSelection", { w: selection.w, h: selection.h })}
          </span>
        </div>
      )}
    </div>
  );
}
