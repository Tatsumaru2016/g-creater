import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore } from "../store/editorStore";
import {
  IconCancel,
  IconCheck,
  IconFlipSelH,
  IconFlipSelV,
  IconTrash,
  ToolIcon,
} from "./icons";

const RECT_KEY = "R";

export function RectToolRailRow() {
  const { t } = useTranslation();
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const selection = useEditorStore((s) => s.selection);
  const flipSelectionHorizontal = useEditorStore((s) => s.flipSelectionHorizontal);
  const flipSelectionVertical = useEditorStore((s) => s.flipSelectionVertical);
  const rotateSelection90CW = useEditorStore((s) => s.rotateSelection90CW);
  const rotateSelection90CCW = useEditorStore((s) => s.rotateSelection90CCW);
  const scaleSelectionUp = useEditorStore((s) => s.scaleSelectionUp);
  const scaleSelectionDown = useEditorStore((s) => s.scaleSelectionDown);
  const deleteSelection = useEditorStore((s) => s.deleteSelection);
  const commitSelection = useEditorStore((s) => s.commitSelection);
  const clearSelection = useEditorStore((s) => s.clearSelection);

  const isRect = tool === "rect";
  const hasSelection = Boolean(selection?.pixels);
  const showPlacementActions = Boolean(
    selection?.floating || selection?.offsetX || selection?.offsetY,
  );
  const label = t("tools.rect");

  return (
    <div className="tool-rail-rect-row">
      <div
        className={`tool-rail-rect-cluster ${isRect ? "expanded" : ""} ${hasSelection ? "has-selection" : ""}`}
      >
        <button
          type="button"
          className={`tool-rail-btn tool-rail-rect-btn ${isRect ? "active" : ""}`}
          title={t("tools.rectDragTitle", { label, key: RECT_KEY })}
          aria-label={label}
          aria-pressed={isRect}
          aria-expanded={isRect}
          onClick={() => setTool("rect")}
        >
          <ToolIcon id="rect" />
          <kbd>{RECT_KEY}</kbd>
        </button>

        {isRect && (
          <div
            className="tool-rail-rect-flyout"
            role="group"
            aria-label={t("selectionFlip.aria")}
          >
            <button
              type="button"
              className="tool-rail-rect-flyout-btn"
              disabled={!hasSelection}
              onClick={flipSelectionHorizontal}
              title={t("selectionFlip.flipHTitle")}
              aria-label={t("selectionFlip.flipHTitleAria")}
            >
              <IconFlipSelH />
              <span>{t("selectionFlip.flipH")}</span>
            </button>
            <button
              type="button"
              className="tool-rail-rect-flyout-btn"
              disabled={!hasSelection}
              onClick={flipSelectionVertical}
              title={t("selectionFlip.flipVTitle")}
              aria-label={t("selectionFlip.flipVTitleAria")}
            >
              <IconFlipSelV />
              <span>{t("selectionFlip.flipV")}</span>
            </button>
            <button
              type="button"
              className="tool-rail-rect-flyout-btn"
              disabled={!hasSelection}
              onClick={rotateSelection90CCW}
              title={t("selectionFlip.rotateCCWTitle")}
              aria-label={t("selectionFlip.rotateCCWTitleAria")}
            >
              <span className="tool-rail-rect-flyout-glyph" aria-hidden>
                ↺
              </span>
              <span>{t("selectionFlip.rotateCCW")}</span>
            </button>
            <button
              type="button"
              className="tool-rail-rect-flyout-btn"
              disabled={!hasSelection}
              onClick={rotateSelection90CW}
              title={t("selectionFlip.rotateCWTitle")}
              aria-label={t("selectionFlip.rotateCWTitleAria")}
            >
              <span className="tool-rail-rect-flyout-glyph" aria-hidden>
                ↻
              </span>
              <span>{t("selectionFlip.rotateCW")}</span>
            </button>
            <button
              type="button"
              className="tool-rail-rect-flyout-btn"
              disabled={!hasSelection}
              onClick={scaleSelectionUp}
              title={t("selectionFlip.scaleUpTitle")}
              aria-label={t("selectionFlip.scaleUpTitleAria")}
            >
              <span className="tool-rail-rect-flyout-glyph" aria-hidden>
                2×
              </span>
              <span>{t("selectionFlip.scaleUp")}</span>
            </button>
            <button
              type="button"
              className="tool-rail-rect-flyout-btn"
              disabled={!hasSelection}
              onClick={scaleSelectionDown}
              title={t("selectionFlip.scaleDownTitle")}
              aria-label={t("selectionFlip.scaleDownTitleAria")}
            >
              <span className="tool-rail-rect-flyout-glyph" aria-hidden>
                ½
              </span>
              <span>{t("selectionFlip.scaleDown")}</span>
            </button>
            <button
              type="button"
              className="tool-rail-rect-flyout-btn tool-rail-rect-flyout-btn-danger"
              disabled={!hasSelection}
              onClick={() => deleteSelection()}
              title={t("selectionFlip.deleteTitle")}
              aria-label={t("selectionFlip.deleteTitleAria")}
            >
              <IconTrash />
              <span>{t("selectionFlip.delete")}</span>
            </button>
            {showPlacementActions && (
              <>
                <div
                  className="tool-rail-rect-flyout-divider"
                  role="separator"
                  aria-hidden
                />
                <button
                  type="button"
                  className="tool-rail-rect-flyout-btn tool-rail-rect-flyout-btn-primary"
                  disabled={!hasSelection}
                  onClick={() => commitSelection()}
                  title={t("selectionFlip.commitTitle")}
                  aria-label={t("selectionFlip.commitTitleAria")}
                >
                  <IconCheck />
                  <span>{t("selectionFlip.commit")}</span>
                </button>
                <button
                  type="button"
                  className="tool-rail-rect-flyout-btn"
                  disabled={!hasSelection}
                  onClick={() => clearSelection()}
                  title={t("selectionFlip.cancelTitle")}
                  aria-label={t("selectionFlip.cancelTitleAria")}
                >
                  <IconCancel />
                  <span>{t("selectionFlip.cancel")}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
