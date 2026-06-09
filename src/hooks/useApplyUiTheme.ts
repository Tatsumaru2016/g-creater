import { useEffect } from "react";
import { applyUiThemeToDocument } from "../lib/uiColor";
import { useUiThemeStore } from "../store/uiThemeStore";

export function useApplyUiTheme(): void {
  const theme = useUiThemeStore((s) => s.theme);

  useEffect(() => {
    applyUiThemeToDocument(theme);
  }, [theme]);
}
