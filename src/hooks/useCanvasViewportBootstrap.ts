import { useLayoutEffect } from "react";
import { afterCanvasLayoutSettled, settleCanvasViewportLayout } from "../lib/canvasDisplay";
import { restoreFloatPanelsToDefaultLayout } from "../lib/restoreFloatPanelLayout";

/** Initial center + ruler draw + default floating panel positions after layout settles. */
export function useCanvasViewportBootstrap(): void {
  useLayoutEffect(() => {
    queueMicrotask(() => settleCanvasViewportLayout(true));
    afterCanvasLayoutSettled(() => {
      afterCanvasLayoutSettled(() => {
        restoreFloatPanelsToDefaultLayout();
      });
    });
  }, []);
}
