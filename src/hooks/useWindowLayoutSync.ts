import { useEffect } from "react";
import { settleCanvasViewportLayout } from "../lib/canvasDisplay";

/** Re-center canvas layout when the window is resized. */
export function useWindowLayoutSync(): void {
  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        settleCanvasViewportLayout(false);
      }, 120);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
    };
  }, []);
}
