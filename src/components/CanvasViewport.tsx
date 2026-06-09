import { type ReactNode, type RefObject, type WheelEvent } from "react";
import { useCanvasPinchResize } from "../hooks/useCanvasPinchResize";
import { useCanvasViewportBootstrap } from "../hooks/useCanvasViewportBootstrap";
import { useEditorStore } from "../store/editorStore";

interface Props {
  children: ReactNode;
  shellRef: RefObject<HTMLDivElement | null>;
  viewportRef: RefObject<HTMLDivElement | null>;
}

export function CanvasViewport({ children, shellRef, viewportRef }: Props) {
  useCanvasViewportBootstrap();
  const { tooltip } = useCanvasPinchResize(viewportRef);
  const showRulerX = useEditorStore((s) => s.showRulerX);
  const showRulerY = useEditorStore((s) => s.showRulerY);

  const handleWheel = (e: WheelEvent) => {
    const store = useEditorStore.getState();
    if (e.ctrlKey) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    if (e.shiftKey) {
      const dx = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      store.setPan(store.panX - dx, store.panY);
      return;
    }

    const nextPanX = store.panX - (Math.abs(e.deltaX) > 0 ? e.deltaX : 0);
    const nextPanY = store.panY - e.deltaY;
    store.setPan(nextPanX, nextPanY);
  };

  return (
    <div
      ref={shellRef}
      className={`canvas-viewport-shell${showRulerX ? " has-ruler-x" : ""}${showRulerY ? " has-ruler-y" : ""}`}
    >
      <div
        ref={viewportRef}
        className="canvas-viewport canvas-pinch-host"
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="canvas-viewport-inner">{children}</div>
      </div>
      {tooltip && (
        <div
          className="canvas-pinch-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
          role="status"
          aria-live="polite"
        >
          <span className="canvas-pinch-tooltip-size">
            {tooltip.w}×{tooltip.h}
          </span>
          <span className="canvas-pinch-tooltip-unit">px</span>
        </div>
      )}
    </div>
  );
}
