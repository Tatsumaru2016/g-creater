import type { ReactNode } from "react";
import { useTranslation } from "../hooks/useTranslation";

export function FloatPanelDragHeader({
  title,
  icon,
  actions,
  onPointerDown,
  className = "",
}: {
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  onPointerDown: (e: React.PointerEvent) => void;
  className?: string;
}) {
  const { t } = useTranslation();

  return (
    <header
      className={`float-panel-drag-header preview-100-caption ${className}`.trim()}
      onPointerDown={onPointerDown}
      title={t("floatPanel.dragTitle")}
    >
      <span className="preview-100-grip" aria-hidden>
        ⠿
      </span>
      {icon}
      {title}
      {actions}
    </header>
  );
}
