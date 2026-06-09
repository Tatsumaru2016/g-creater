import { createRoot } from "react-dom/client";
import App from "./App";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { PreviewPopoutApp } from "./components/PreviewPopoutApp";
import { applyUiThemeToDocument } from "./lib/uiColor";
import { DEFAULT_UI_THEME } from "./types/uiTheme";
import "./styles.css";

applyUiThemeToDocument(DEFAULT_UI_THEME);

const popout = new URLSearchParams(window.location.search).get("popout");

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root element");
}

createRoot(root).render(
  <AppErrorBoundary>
    {popout === "preview" ? <PreviewPopoutApp /> : <App />}
  </AppErrorBoundary>,
);
