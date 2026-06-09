import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore } from "../store/editorStore";
import { ToolIcon } from "./icons";

export function ColorPickerRail() {
  const { t } = useTranslation();
  const tool = useEditorStore((s) => s.tool);
  const toolBeforeColor = useEditorStore((s) => s.toolBeforeColor);
  const setTool = useEditorStore((s) => s.setTool);

  const active = tool === "color";

  return (
    <button
      type="button"
      className={`tool-rail-btn ${active ? "active" : ""}`}
      title={t("tools.colorPickerTitle")}
      aria-label={t("tools.colorPicker")}
      aria-pressed={active}
      onClick={() => setTool(active ? toolBeforeColor : "color")}
    >
      <ToolIcon id="color" />
      <kbd>I</kbd>
    </button>
  );
}
