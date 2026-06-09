import { useLayoutEffect, useRef, type RefObject } from "react";

import {
  drawHorizontalRuler,
  drawVerticalRuler,
  measureCanvasRulers,
  syncRulerCanvasBackingStore,
} from "../lib/canvasRulers";
import {
  afterCanvasLayoutSettled,
  subscribeCanvasDisplay,
} from "../lib/canvasDisplay";
import { registerRulerRedraw } from "../lib/canvasRenderer";
import { useEditorStore } from "../store/editorStore";
import { useUiThemeStore } from "../store/uiThemeStore";

function readRulerColors() {
  const css = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) =>
    css.getPropertyValue(name).trim() || fallback;
  return {
    bg:
      pick("--ruler-bg", "") ||
      pick("--hud-bg", "rgba(22, 26, 34, 0.94)"),
    baseline:
      pick("--ruler-line", "") ||
      pick("--border", "rgba(255, 255, 255, 0.24)"),
    minor:
      pick("--ruler-line-minor", "") ||
      pick("--grid-line-minor", "rgba(255, 255, 255, 0.1)"),
    mid:
      pick("--ruler-line-mid", "") ||
      pick("--text-muted", "rgba(139, 149, 168, 0.38)"),
    major:
      pick("--ruler-line-major", "") ||
      pick("--grid-line-major", "rgba(255, 255, 255, 0.18)"),
    label:
      pick("--ruler-text", "") ||
      pick("--text", "rgba(240, 243, 250, 0.92)"),
    origin: pick("--center-line", "rgba(255, 92, 92, 0.9)"),
    cursorX: pick("--ruler-cursor-x", "rgba(99, 179, 237, 0.95)"),
    cursorY: pick("--ruler-cursor-y", "rgba(255, 159, 67, 0.92)"),
  };
}

interface Props {
  shellRef: RefObject<HTMLElement | null>;
  viewportRef: RefObject<HTMLElement | null>;
}

/** Rulers pinned over the canvas shell (above floating panels, never scroll). */
export function CanvasRulerOverlay({ shellRef, viewportRef }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rulerXRef = useRef<HTMLCanvasElement>(null);
  const rulerYRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<() => void>(() => {});
  const showRulerX = useEditorStore((s) => s.showRulerX);
  const showRulerY = useEditorStore((s) => s.showRulerY);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const zoom = useEditorStore((s) => s.zoom);
  const canvasRevision = useEditorStore((s) => s.canvasRevision);
  const zoomRevision = useEditorStore((s) => s.zoomRevision);
  const canvasWidth = useEditorStore((s) => s.project.width);
  const canvasHeight = useEditorStore((s) => s.project.height);
  const flipViewH = useEditorStore((s) => s.flipViewH);
  const flipViewV = useEditorStore((s) => s.flipViewV);
  const theme = useUiThemeStore((s) => s.theme);
  const cursorPosition = useEditorStore((s) => s.cursorPosition);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const shell = shellRef.current;
    if (!viewport || !shell) return;

    const draw = () => {
      const canvasEl = viewport.querySelector<HTMLCanvasElement>(".pixel-canvas");
      if (!canvasEl) {
        requestAnimationFrame(draw);
        return;
      }

      const editor = useEditorStore.getState();
      const artW = editor.project.width;
      const artH = editor.project.height;
      const xCanvas = rulerXRef.current;
      const yCanvas = rulerYRef.current;
      if ((showRulerX && !xCanvas) || (showRulerY && !yCanvas)) {
        requestAnimationFrame(draw);
        return;
      }

      const shellRect = shell.getBoundingClientRect();
      if (shellRect.width < 2 || shellRect.height < 2) {
        requestAnimationFrame(draw);
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const colors = readRulerColors();

      let xW = 0;
      let xH = 0;
      let yW = 0;
      let yH = 0;

      if (xCanvas && showRulerX) {
        ({ w: xW, h: xH } = syncRulerCanvasBackingStore(xCanvas, dpr));
        if (xCanvas.getBoundingClientRect().width < 2) {
          requestAnimationFrame(draw);
          return;
        }
      }
      if (yCanvas && showRulerY) {
        ({ w: yW, h: yH } = syncRulerCanvasBackingStore(yCanvas, dpr));
        if (yCanvas.getBoundingClientRect().height < 2) {
          requestAnimationFrame(draw);
          return;
        }
      }

      const metrics = measureCanvasRulers(
        viewport,
        canvasEl,
        artW,
        artH,
        editor.zoom,
        showRulerX,
        showRulerY,
        xCanvas,
        yCanvas,
      );

      const cursor = useEditorStore.getState().cursorPosition;

      if (xCanvas && showRulerX) {
        const ctx = xCanvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawHorizontalRuler(ctx, xW, xH, metrics, colors, cursor?.x ?? null);
        }
      }

      if (yCanvas && showRulerY) {
        const ctx = yCanvas.getContext("2d");
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawVerticalRuler(ctx, yW, yH, metrics, colors, cursor?.y ?? null);
        }
      }
    };

    drawRef.current = draw;

    const schedule = () => requestAnimationFrame(draw);
    registerRulerRedraw(() => drawRef.current());
    const ro = new ResizeObserver(schedule);
    ro.observe(shell);
    ro.observe(viewport);
    const inner = viewport.querySelector(".canvas-viewport-inner");
    if (inner) ro.observe(inner);
    const canvasEl = viewport.querySelector<HTMLCanvasElement>(".pixel-canvas");
    if (canvasEl) ro.observe(canvasEl);
    const stage = viewport.querySelector(".canvas-stage");
    if (stage) ro.observe(stage);
    viewport.addEventListener("scroll", schedule, { passive: true });
    schedule();
    afterCanvasLayoutSettled(schedule);
    const unsubDisplay = subscribeCanvasDisplay(schedule);
    const unsubCursor = useEditorStore.subscribe((state, prev) => {
      if (state.cursorPosition !== prev.cursorPosition) schedule();
    });
    return () => {
      unsubCursor();
      unsubDisplay();
      viewport.removeEventListener("scroll", schedule);
      ro.disconnect();
      registerRulerRedraw(null);
    };
  }, [
    shellRef,
    viewportRef,
    showRulerX,
    showRulerY,
    panX,
    panY,
    zoom,
    canvasRevision,
    zoomRevision,
    canvasWidth,
    canvasHeight,
    flipViewH,
    flipViewV,
    theme,
    cursorPosition,
  ]);

  if (!showRulerX && !showRulerY) return null;

  return (
    <div
      ref={hostRef}
      className={`canvas-ruler-host${showRulerX ? " has-ruler-x" : ""}${showRulerY ? " has-ruler-y" : ""}`}
      aria-hidden
    >
      <div className="canvas-ruler-layer">
        {showRulerX && <canvas ref={rulerXRef} className="canvas-ruler-x" />}
        {showRulerY && <canvas ref={rulerYRef} className="canvas-ruler-y" />}
        {showRulerX && showRulerY && <div className="canvas-ruler-corner" />}
      </div>
    </div>
  );
}
