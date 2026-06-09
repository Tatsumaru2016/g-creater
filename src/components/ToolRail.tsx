import type { ToolId } from "../types";
import { useTranslation } from "../hooks/useTranslation";
import { useEditorStore } from "../store/editorStore";
import { ColorPickerRail } from "./ColorPickerRail";
import { RectToolRailRow } from "./RectToolRailRow";
import { ShapeToolRailRow } from "./ShapeToolRailRow";
import { ToolIcon } from "./icons";
import type { TranslationKey } from "../i18n/types";

const PEN_TOOL = { id: "pen" as const, labelKey: "tools.pen" as const, key: "B" };

const TOOLS_BEFORE_SHAPE: { id: ToolId; labelKey: TranslationKey; key: string }[] = [
  { id: "eraser", labelKey: "tools.eraser", key: "E" },
  { id: "fill", labelKey: "tools.fill", key: "G" },
];

const TOOLS_AFTER_RECT: { id: ToolId; labelKey: TranslationKey; key: string }[] = [
  { id: "move", labelKey: "tools.move", key: "V" },
];

function ToolRailButton({
  id,
  label,
  keyHint,
  active,
  onSelect,
}: {
  id: ToolId;
  label: string;
  keyHint: string;
  active: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className={`tool-rail-btn ${active ? "active" : ""}`}
      title={
        id === "rect"
          ? t("tools.rectDragTitle", { label, key: keyHint })
          : t("tools.toolTitle", { label, key: keyHint })
      }
      aria-label={label}
      aria-pressed={active}
      onClick={onSelect}
    >
      <ToolIcon id={id} />
      <kbd>{keyHint}</kbd>
    </button>
  );
}

export function ToolRail() {
  const { t } = useTranslation();
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);

  return (
    <div className="tool-rail" aria-label={t("tools.rail")}>
      <div className="tool-rail-inner">
        <ToolRailButton
          id={PEN_TOOL.id}
          label={t(PEN_TOOL.labelKey)}
          keyHint={PEN_TOOL.key}
          active={tool === PEN_TOOL.id}
          onSelect={() => setTool(PEN_TOOL.id)}
        />
        <ColorPickerRail />
        {TOOLS_BEFORE_SHAPE.map((toolDef) => (
          <ToolRailButton
            key={toolDef.id}
            id={toolDef.id}
            label={t(toolDef.labelKey)}
            keyHint={toolDef.key}
            active={tool === toolDef.id}
            onSelect={() => setTool(toolDef.id)}
          />
        ))}
        <ShapeToolRailRow />
        <RectToolRailRow />
        {TOOLS_AFTER_RECT.map((toolDef) => (
          <ToolRailButton
            key={toolDef.id}
            id={toolDef.id}
            label={t(toolDef.labelKey)}
            keyHint={toolDef.key}
            active={tool === toolDef.id}
            onSelect={() => setTool(toolDef.id)}
          />
        ))}
      </div>
    </div>
  );
}
