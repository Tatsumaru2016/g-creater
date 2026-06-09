import { useTranslation } from "../hooks/useTranslation";
import { restoreFloatPanelsToDefaultLayout } from "../lib/restoreFloatPanelLayout";
import { useUiLayoutStore } from "../store/uiLayoutStore";

export function FloatPanelRestoreButton({
  className = "",
}: {
  className?: string;
}) {
  const { t } = useTranslation();
  const atDefault = useUiLayoutStore((s) => s.floatPanelsAtDefault);

  return (
    <button
      type="button"
      className={`topbar-text-btn topbar-text-btn-reset${atDefault ? " active" : ""} ${className}`.trim()}
      title={t("layout.panelRestoreTitle")}
      aria-pressed={atDefault}
      onClick={() => restoreFloatPanelsToDefaultLayout()}
    >
      {t("layout.panelRestore")}
    </button>
  );
}
