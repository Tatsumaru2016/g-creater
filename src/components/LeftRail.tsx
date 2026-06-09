import { useTranslation } from "../hooks/useTranslation";
import { ToolRail } from "./ToolRail";

export function LeftRail() {
  const { t } = useTranslation();

  return (
    <aside className="left-rail" aria-label={t("tools.leftRail")}>
      <ToolRail />
    </aside>
  );
}
