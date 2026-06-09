import { useCallback, useEffect, useRef, useState } from "react";
import { clampCanvasSize } from "../lib/canvasSizes";
import { useEditorStore } from "../store/editorStore";

type PointerPt = { x: number; y: number };

function pointerDistance(a: PointerPt, b: PointerPt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointerCenter(
  a: PointerPt,
  b: PointerPt,
  container: DOMRect,
): { x: number; y: number } {
  return {
    x: (a.x + b.x) / 2 - container.left,
    y: (a.y + b.y) / 2 - container.top,
  };
}

export function useCanvasPinchResize(
  containerRef: React.RefObject<HTMLElement | null>,
) {
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const pointersRef = useRef(new Map<number, PointerPt>());
  const pinchRef = useRef<{
    startDist: number;
    startW: number;
    startH: number;
    historySaved: boolean;
  } | null>(null);

  const applySize = useCallback((w: number, h: number) => {
    const store = useEditorStore.getState();
    const p = store.project;
    if (p.width === w && p.height === h) return;

    if (!pinchRef.current?.historySaved) {
      store.pushHistory();
      if (pinchRef.current) pinchRef.current.historySaved = true;
    }
    store.resizeCanvas(w, h, { recordHistory: false, adjustZoom: false });
  }, []);

  const endPinch = useCallback(() => {
    pinchRef.current = null;
    setTooltip(null);
    useEditorStore.getState().invalidateCanvasView();
  }, []);

  const updatePinch = useCallback(() => {
    const container = containerRef.current;
    const pins = pointersRef.current;
    if (!container || pins.size !== 2 || !pinchRef.current) return;

    const [a, b] = [...pins.values()];
    const dist = pointerDistance(a, b);
    if (dist < 8) return;

    const scale = dist / pinchRef.current.startDist;
    const w = clampCanvasSize(Math.round(pinchRef.current.startW * scale));
    const h = clampCanvasSize(Math.round(pinchRef.current.startH * scale));

    const rect = container.getBoundingClientRect();
    const center = pointerCenter(a, b, rect);
    setTooltip({ x: center.x, y: center.y, w, h });
    applySize(w, h);
  }, [applySize, containerRef]);

  const tryStartPinch = useCallback(() => {
    const pins = pointersRef.current;
    if (pins.size !== 2) return;

    const [a, b] = [...pins.values()];
    const dist = pointerDistance(a, b);
    if (dist < 24) return;

    const p = useEditorStore.getState().project;
    pinchRef.current = {
      startDist: dist,
      startW: p.width,
      startH: p.height,
      historySaved: false,
    };
    updatePinch();
  }, [updatePinch]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointersRef.current.size === 2) {
        tryStartPinch();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointersRef.current.size === 2 && pinchRef.current) {
        e.preventDefault();
        updatePinch();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) {
        endPinch();
      } else if (pointersRef.current.size === 2) {
        tryStartPinch();
      }
    };

    const onPointerCancel = onPointerUp;

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove, { passive: false });
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [containerRef, tryStartPinch, updatePinch, endPinch]);

  return { tooltip };
}
