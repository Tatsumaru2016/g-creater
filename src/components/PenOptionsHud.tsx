import { cycleBrushSize, cycleSymmetry, type SymmetryMode } from "../lib/brush";
import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore } from "../store/editorStore";

const SYMMETRY_LABEL: Record<SymmetryMode, string> = {
  off: "—",
  h: "↔",
  v: "↕",
  hv: "✛",
};

export function PenOptionsHud() {
  const { t } = useTranslation();
  const tool = useEditorStore((s) => s.tool);
  const brushSize = useEditorStore((s) => s.brushSize);
  const symmetryMode = useEditorStore((s) => s.symmetryMode);
  const setBrushSize = useEditorStore((s) => s.setBrushSize);
  const setSymmetryMode = useEditorStore((s) => s.setSymmetryMode);

  if (tool !== "pen" && tool !== "eraser") return null;

  return (
    <div className="hud-pill-row pen-options-hud">
      <button
        type="button"
        className="hud-pill hud-pill-btn"
        title={t("brush.sizeTitle")}
        onClick={() => setBrushSize(cycleBrushSize(brushSize))}
      >
        {t("brush.sizeLabel", { size: brushSize })}
      </button>
      <button
        type="button"
        className={`hud-pill hud-pill-btn ${symmetryMode !== "off" ? "active" : ""}`}
        title={t("brush.symmetryTitle")}
        onClick={() => setSymmetryMode(cycleSymmetry(symmetryMode))}
      >
        {t("brush.symmetryLabel")} {SYMMETRY_LABEL[symmetryMode]}
      </button>
    </div>
  );
}
