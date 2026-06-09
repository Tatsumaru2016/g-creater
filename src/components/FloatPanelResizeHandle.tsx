import { useTranslation } from "../hooks/useTranslation";

interface Props {
  onPointerDown: (e: React.PointerEvent) => void;
}

export function FloatPanelResizeHandle({ onPointerDown }: Props) {
  const { t } = useTranslation();
  return (
    <div
      className="float-panel-resize-handle"
      role="separator"
      aria-orientation="both"
      aria-label={t("floatPanel.resize")}
      title={t("floatPanel.resize")}
      onPointerDown={onPointerDown}
    />
  );
}
