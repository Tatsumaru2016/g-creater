import { useCallback, type CSSProperties, type RefObject } from "react";
import { markFloatPanelsCustomized } from "../lib/restoreFloatPanelLayout";

export interface PanelSize {
  width: number;
  height: number;
}

export interface PanelResizeBinding {
  size: PanelSize | null;
  setSize: (size: PanelSize) => void;
  setPosition: (pos: { x: number; y: number }) => void;
  position: { x: number; y: number } | null;
}

export interface PanelResizeLimits {
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxHeight: number;
}

export function usePanelResize(
  panelRef: RefObject<HTMLElement | null>,
  binding: PanelResizeBinding,
  limits: PanelResizeLimits,
) {
  const { size, setSize, setPosition, position } = binding;

  const sizeStyle: CSSProperties = size
    ? {
        width: size.width,
        height: size.height,
        maxWidth: "none",
        maxHeight: "none",
      }
    : {};

  const onResizePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const panel = panelRef.current;
      const bounds = panel?.offsetParent as HTMLElement | null;
      if (!panel || !bounds) return;

      e.preventDefault();
      e.stopPropagation();
      panel.setPointerCapture(e.pointerId);

      const boundsRect = bounds.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const startW = panel.offsetWidth;
      const startH = panel.offsetHeight;
      const startX = e.clientX;
      const startY = e.clientY;

      if (!position) {
        setPosition({
          x: panelRect.left - boundsRect.left,
          y: panelRect.top - boundsRect.top,
        });
      }
      markFloatPanelsCustomized();

      const clampSize = (w: number, h: number) => ({
        width: Math.round(
          Math.max(limits.minWidth, Math.min(limits.maxWidth, w)),
        ),
        height: Math.round(
          Math.max(limits.minHeight, Math.min(limits.maxHeight, h)),
        ),
      });

      const onMove = (ev: PointerEvent) => {
        const dw = ev.clientX - startX;
        const dh = ev.clientY - startY;
        setSize(clampSize(startW + dw, startH + dh));
      };

      const onUp = (ev: PointerEvent) => {
        panel.releasePointerCapture(ev.pointerId);
        panel.removeEventListener("pointermove", onMove);
        panel.removeEventListener("pointerup", onUp);
        panel.removeEventListener("pointercancel", onUp);
      };

      panel.addEventListener("pointermove", onMove);
      panel.addEventListener("pointerup", onUp);
      panel.addEventListener("pointercancel", onUp);
    },
    [panelRef, limits, position, setPosition, setSize],
  );

  return { sizeStyle, onResizePointerDown };
}
