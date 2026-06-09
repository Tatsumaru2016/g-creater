import { useTranslation } from "../hooks/useTranslation";
import { featureEnabled } from "../lib/featureGate";
import { useEditorStore } from "../store/editorStore";
import type { ShapeKind } from "../types";
import {
  IconCircle,
  IconEllipse,
  IconLine,
  IconRectShape,
  IconShapes,
} from "./icons";

const SHAPE_KEY = "L";

const SHAPE_OPTIONS: {
  kind: ShapeKind;
  icon: typeof IconLine;
  labelKey:
    | "tools.shapeLine"
    | "tools.shapeCircle"
    | "tools.shapeRect"
    | "tools.shapeEllipse"
    | "tools.shapeBezier";
}[] = [
  { kind: "line", icon: IconLine, labelKey: "tools.shapeLine" },
  { kind: "circle", icon: IconCircle, labelKey: "tools.shapeCircle" },
  { kind: "rect", icon: IconRectShape, labelKey: "tools.shapeRect" },
  { kind: "ellipse", icon: IconEllipse, labelKey: "tools.shapeEllipse" },
  ...(featureEnabled("bezierTool")
    ? [{ kind: "bezier" as const, icon: IconLine, labelKey: "tools.shapeBezier" as const }]
    : []),
];

function ActiveShapeIcon({ kind }: { kind: ShapeKind }) {
  const opt = SHAPE_OPTIONS.find((o) => o.kind === kind)!;
  const Icon = opt.icon;
  return <Icon />;
}

export function ShapeToolRailRow() {
  const { t } = useTranslation();
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const shapeKind = useEditorStore((s) => s.shapeKind);
  const setShapeKind = useEditorStore((s) => s.setShapeKind);

  const isShape = tool === "shape";
  const label = t("tools.shape");

  const selectShape = (kind: ShapeKind) => {
    setShapeKind(kind);
    if (!isShape) setTool("shape");
  };

  return (
    <div className="tool-rail-shape-row">
      <div className={`tool-rail-shape-cluster ${isShape ? "expanded" : ""}`}>
        <button
          type="button"
          className={`tool-rail-btn tool-rail-shape-btn ${isShape ? "active" : ""}`}
          title={t("tools.shapeDragTitle", { label, key: SHAPE_KEY })}
          aria-label={label}
          aria-pressed={isShape}
          aria-expanded={isShape}
          onClick={() => setTool("shape")}
        >
          {isShape ? <ActiveShapeIcon kind={shapeKind} /> : <IconShapes />}
          <kbd>{SHAPE_KEY}</kbd>
        </button>

        {isShape && (
          <div
            className="tool-rail-shape-flyout"
            role="group"
            aria-label={t("tools.shapePicker")}
          >
            {SHAPE_OPTIONS.map(({ kind, icon: Icon, labelKey }) => (
              <button
                key={kind}
                type="button"
                className={`tool-rail-shape-flyout-btn ${shapeKind === kind ? "active" : ""}`}
                onClick={() => selectShape(kind)}
                title={t(labelKey)}
                aria-label={t(labelKey)}
                aria-pressed={shapeKind === kind}
              >
                <Icon />
                <span>{t(labelKey)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
