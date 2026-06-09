import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { compositeFrame } from "../lib/composite";
import { rgbaToCss } from "../lib/color";
import { useEditorStore } from "../store/editorStore";
import {
  drawDimOutsideSelection,
  drawFloatingSelection,
  drawMarqueeRect,
  paintSelectionCutout,
} from "../lib/drawSelectionOverlay";
import {
  getPaintColorForPointer,
  isSecondaryDrawButton,
  pickColorSlotFromPointer,
} from "../lib/drawColor";
import { normalizeBox } from "../lib/drawShapes";
import { useDrawingPrefsStore } from "../store/drawingPrefsStore";
import { subscribeCanvasDisplay } from "../lib/canvasDisplay";
import { registerMainCanvasRedraw } from "../lib/canvasRenderer";
import {
  getCanvasCenterLineColor,
  getCanvasGridColors,
  getCanvasSelectionColors,
} from "../lib/uiColor";
import { useUiThemeStore } from "../store/uiThemeStore";
import type { Rgba } from "../types";

function screenToPixel(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  width: number,
  height: number,
  zoom: number,
  flipH: boolean,
  flipV: boolean,
): { x: number; y: number } | null {
  const scale = zoom;
  // Pan is applied on `.canvas-stage` transform; rect already includes it.
  const ox = rect.left;
  const oy = rect.top;
  let lx = (clientX - ox) / scale;
  let ly = (clientY - oy) / scale;
  if (flipH) lx = width - 1 - lx;
  if (flipV) ly = height - 1 - ly;
  const x = Math.floor(lx);
  const y = Math.floor(ly);
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return { x, y };
}

export function PixelCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [rectStart, setRectStart] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [rectPreview, setRectPreview] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [dashOffset, setDashOffset] = useState(0);
  const [linePreview, setLinePreview] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [cursorLabel, setCursorLabel] = useState<{
    left: number;
    top: number;
    text: string;
  } | null>(null);
  const drewHistoryRef = useRef(false);
  const strokeColorRef = useRef<Rgba | null>(null);
  const drawRef = useRef<() => void>(() => {});

  const canvasWidth = useEditorStore((s) => s.project.width);
  const canvasHeight = useEditorStore((s) => s.project.height);
  const zoom = useEditorStore((s) => s.zoom);
  const canvasRevision = useEditorStore((s) => s.canvasRevision);
  const zoomRevision = useEditorStore((s) => s.zoomRevision);
  const tool = useEditorStore((s) => s.tool);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const selection = useEditorStore((s) => s.selection);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const lineStart = useEditorStore((s) => s.lineStart);
  const shapeStart = useEditorStore((s) => s.shapeStart);
  const shapeKind = useEditorStore((s) => s.shapeKind);
  const primaryColor = useEditorStore((s) => s.project.primaryColor);
  const secondaryColor = useEditorStore((s) => s.project.secondaryColor);
  const uiTheme = useUiThemeStore((s) => s.theme);
  const gridColors = getCanvasGridColors(uiTheme);
  const centerLineColor = getCanvasCenterLineColor(uiTheme);
  const assignColor = useEditorStore((s) => s.assignColor);
  const setActiveColorSlot = useEditorStore((s) => s.setActiveColorSlot);
  const setCursorPosition = useEditorStore((s) => s.setCursorPosition);

  const paintPixel = useEditorStore((s) => s.paintPixel);
  const erasePixel = useEditorStore((s) => s.erasePixel);
  const fillAt = useEditorStore((s) => s.fillAt);
  const pickColor = useEditorStore((s) => s.pickColor);
  const startLine = useEditorStore((s) => s.startLine);
  const commitLine = useEditorStore((s) => s.commitLine);
  const startShape = useEditorStore((s) => s.startShape);
  const commitShape = useEditorStore((s) => s.commitShape);
  const bezierDraft = useEditorStore((s) => s.bezierDraft);
  const addBezierPoint = useEditorStore((s) => s.addBezierPoint);
  const pushHistory = useEditorStore((s) => s.pushHistory);
  const setSelectionRect = useEditorStore((s) => s.setSelectionRect);
  const moveSelection = useEditorStore((s) => s.moveSelection);
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const editor = useEditorStore.getState();
    const { project } = editor;
    const width = project.width;
    const height = project.height;
    const zoom = editor.zoom;
    const { frames, currentFrameIndex } = project;
    const frame = frames[currentFrameIndex];
    const flipViewH = editor.flipViewH;
    const flipViewV = editor.flipViewV;
    const onionSkin = editor.onionSkin;
    const onionBefore = editor.onionBefore;
    const onionAfter = editor.onionAfter;
    const onionOpacity = editor.onionOpacity;
    const showGrid = editor.showGrid;
    const tileEdgeHighlight = editor.tileEdgeHighlight;
    const lineStart = editor.lineStart;
    const shapeStart = editor.shapeStart;
    const shapeKind = editor.shapeKind;
    const storeSelection = editor.selection;
    const primaryColor = project.primaryColor;

    const dpr = window.devicePixelRatio || 1;
    const cw = width * zoom;
    const ch = height * zoom;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Keep canvas transparent so checker background (CSS) shows through alpha.
    ctx.clearRect(0, 0, cw, ch);

    const drawFrame = (
      f: (typeof frames)[0],
      alpha: number,
      tint?: string,
    ) => {
      const comp = compositeFrame(f, width, height, {
        forOnionSkin: alpha < 1,
      });
      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const octx = off.getContext("2d")!;
      octx.putImageData(new ImageData(new Uint8ClampedArray(comp), width, height), 0, 0);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (flipViewH || flipViewV) {
        ctx.translate(flipViewH ? cw : 0, flipViewV ? ch : 0);
        ctx.scale(flipViewH ? -1 : 1, flipViewV ? -1 : 1);
      }
      ctx.drawImage(off, 0, 0, width, height, 0, 0, cw, ch);
      if (tint) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, cw, ch);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    };

    if (onionSkin) {
      for (let i = onionBefore; i >= 1; i--) {
        const idx = currentFrameIndex - i;
        if (idx >= 0) {
          const fade = 1 - (i - 1) / Math.max(1, onionBefore);
          drawFrame(
            frames[idx],
            onionOpacity * fade,
            "rgba(255,90,90,0.45)",
          );
        }
      }
      for (let i = 1; i <= onionAfter; i++) {
        const idx = currentFrameIndex + i;
        if (idx < frames.length) {
          const fade = 1 - (i - 1) / Math.max(1, onionAfter);
          drawFrame(
            frames[idx],
            onionOpacity * fade,
            "rgba(90,160,255,0.45)",
          );
        }
      }
    }

    drawFrame(frame, 1);

    const selectionColors = getCanvasSelectionColors(uiTheme);

    if (rectPreview && tool === "rect") {
      drawMarqueeRect(ctx, rectPreview, zoom, selectionColors, {
        fill: true,
        preview: true,
        dashOffset,
      });
    }

    if (storeSelection?.pixels) {
      const selRect = {
        x: storeSelection.x + storeSelection.offsetX,
        y: storeSelection.y + storeSelection.offsetY,
        w: storeSelection.w,
        h: storeSelection.h,
      };
      paintSelectionCutout(ctx, selRect, zoom);
      drawDimOutsideSelection(ctx, cw, ch, selRect, zoom, selectionColors);
      drawFloatingSelection(
        ctx,
        storeSelection.pixels,
        selRect,
        zoom,
        uiTheme.canvasBgColor,
      );
      drawMarqueeRect(ctx, selRect, zoom, selectionColors, { dashOffset });
    }

    const previewStroke = strokeColorRef.current ?? primaryColor;
    const previewCss = rgbaToCss(previewStroke);

    const lineEnd = linePreview ?? lineStart;
    if (lineStart && lineEnd && tool === "pen") {
      ctx.strokeStyle = previewCss;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = Math.max(1, zoom * 0.15);
      ctx.beginPath();
      ctx.moveTo(
        lineStart.x * zoom + zoom / 2,
        lineStart.y * zoom + zoom / 2,
      );
      ctx.lineTo(
        lineEnd.x * zoom + zoom / 2,
        lineEnd.y * zoom + zoom / 2,
      );
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const shapeEnd = linePreview ?? shapeStart;
    if (shapeStart && shapeEnd && tool === "shape") {
      ctx.strokeStyle = previewCss;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = Math.max(1, zoom * 0.15);
      if (shapeKind === "line") {
        ctx.beginPath();
        ctx.moveTo(
          shapeStart.x * zoom + zoom / 2,
          shapeStart.y * zoom + zoom / 2,
        );
        ctx.lineTo(
          shapeEnd.x * zoom + zoom / 2,
          shapeEnd.y * zoom + zoom / 2,
        );
        ctx.stroke();
      } else if (shapeKind === "rect") {
        const box = normalizeBox(
          shapeStart.x,
          shapeStart.y,
          shapeEnd.x,
          shapeEnd.y,
        );
        drawMarqueeRect(ctx, box, zoom, selectionColors, {
          fill: false,
          preview: true,
          dashOffset,
        });
      } else if (shapeKind === "circle") {
        const r =
          Math.hypot(shapeEnd.x - shapeStart.x, shapeEnd.y - shapeStart.y) *
          zoom;
        ctx.beginPath();
        ctx.arc(
          shapeStart.x * zoom + zoom / 2,
          shapeStart.y * zoom + zoom / 2,
          Math.max(0.5, r),
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      } else {
        const box = normalizeBox(
          shapeStart.x,
          shapeStart.y,
          shapeEnd.x,
          shapeEnd.y,
        );
        const cx = box.x * zoom + (box.w * zoom) / 2;
        const cy = box.y * zoom + (box.h * zoom) / 2;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          Math.max(0.5, (box.w * zoom) / 2),
          Math.max(0.5, (box.h * zoom) / 2),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (tileEdgeHighlight && width >= 1 && height >= 1) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 200, 80, 0.95)";
      ctx.lineWidth = Math.max(2, zoom * 0.2);
      ctx.setLineDash([Math.max(2, zoom * 0.5), Math.max(2, zoom * 0.5)]);
      ctx.strokeRect(
        zoom * 0.5,
        zoom * 0.5,
        cw - zoom,
        ch - zoom,
      );
      ctx.restore();
    }

    if (showGrid && zoom >= 4) {
      const majorEvery = 8;
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x++) {
        ctx.strokeStyle =
          x % majorEvery === 0 ? gridColors.major : gridColors.minor;
        ctx.beginPath();
        ctx.moveTo(x * zoom + 0.5, 0);
        ctx.lineTo(x * zoom + 0.5, ch);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y++) {
        ctx.strokeStyle =
          y % majorEvery === 0 ? gridColors.major : gridColors.minor;
        ctx.beginPath();
        ctx.moveTo(0, y * zoom + 0.5);
        ctx.lineTo(cw, y * zoom + 0.5);
        ctx.stroke();
      }

      // 中心十字（テーマ連動の赤系）
      ctx.strokeStyle = centerLineColor;
      ctx.lineWidth = Math.max(1, zoom >= 16 ? 2 : 1.25);
      const centerX = cw / 2 + 0.5;
      const centerY = ch / 2 + 0.5;
      ctx.beginPath();
      ctx.moveTo(centerX, 0);
      ctx.lineTo(centerX, ch);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(cw, centerY);
      ctx.stroke();
    }
  }, [rectPreview, tool, dashOffset, uiTheme, linePreview, gridColors, centerLineColor]);

  const shapeMarqueePreview =
    tool === "shape" &&
    shapeStart &&
    shapeKind !== "line" &&
    shapeKind !== "bezier" &&
    Boolean(linePreview);

  useEffect(() => {
    if (!selection?.pixels && !rectPreview && !shapeMarqueePreview) return;
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      if (t - last >= 90) {
        last = t;
        setDashOffset((d) => (d + 1) % 8);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [selection?.pixels, rectPreview, shapeMarqueePreview]);

  drawRef.current = draw;

  useLayoutEffect(() => {
    drawRef.current();
  }, [
    draw,
    rectPreview,
    dashOffset,
    linePreview,
    canvasWidth,
    canvasHeight,
    zoom,
    canvasRevision,
    zoomRevision,
  ]);

  useLayoutEffect(() => {
    const redraw = () => drawRef.current();
    registerMainCanvasRedraw(redraw);
    redraw();
    const schedule = () => requestAnimationFrame(redraw);
    const unsub = subscribeCanvasDisplay(schedule);
    return () => {
      unsub();
      registerMainCanvasRedraw(null);
    };
  }, []);

  type CanvasPointer = {
    clientX: number;
    clientY: number;
    button: number;
    shiftKey: boolean;
    ctrlKey: boolean;
    pressure?: number;
  };

  const getPixelAtCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return screenToPixel(
      clientX,
      clientY,
      rect,
      canvasWidth,
      canvasHeight,
      zoom,
      useEditorStore.getState().flipViewH,
      useEditorStore.getState().flipViewV,
    );
  };

  const getPixelAt = (e: CanvasPointer) =>
    getPixelAtCoords(e.clientX, e.clientY);

  const paintColorFor = (e: CanvasPointer) =>
    getPaintColorForPointer(
      e as React.MouseEvent,
      primaryColor,
      secondaryColor,
    );

  const setColorSampleArmed = useEditorStore((s) => s.setColorSampleArmed);
  const colorSampleArmed = useEditorStore((s) => s.colorSampleArmed);

  const pickColorAt = (pos: { x: number; y: number }, e: CanvasPointer) => {
    const picked = pickColor(pos.x, pos.y);
    if (!picked) return;
    const slot = pickColorSlotFromPointer(e);
    assignColor(picked, slot);
    setActiveColorSlot(slot);
    setColorSampleArmed(false);
  };

  const applyTool = (
    pos: { x: number; y: number },
    e: CanvasPointer,
    pressure = 0.5,
  ) => {
    const color = paintColorFor(e);
    strokeColorRef.current = color;
    if (tool === "pen") {
      if (!drewHistoryRef.current) {
        pushHistory();
        drewHistoryRef.current = true;
      }
      paintPixel(pos.x, pos.y, color, pressure);
    } else if (tool === "eraser") {
      if (!drewHistoryRef.current) {
        pushHistory();
        drewHistoryRef.current = true;
      }
      erasePixel(pos.x, pos.y, pressure);
    } else if (tool === "fill") {
      fillAt(pos.x, pos.y, color);
    } else if (tool === "color") {
      pickColorAt(pos, e);
    } else if (tool === "move" && selection) {
      moveSelection(
        pos.x - (selection.x + selection.offsetX),
        pos.y - (selection.y + selection.offsetY),
      );
    }
  };

  const runCoalescedStroke = (native: React.PointerEvent) => {
    const useCoalesced = useDrawingPrefsStore.getState().tabletCoalescedEvents;
    const events =
      useCoalesced && native.getCoalescedEvents
        ? native.getCoalescedEvents()
        : [native];
    for (const ev of events) {
      const pos = getPixelAtCoords(ev.clientX, ev.clientY);
      if (!pos) continue;
      const pressure =
        ev.pointerType === "pen" ? ev.pressure : 0.5;
      applyTool(pos, ev, pressure);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 1) return;
    const pos = getPixelAt(e);
    if (!pos) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    if (tool === "shape" && shapeKind === "bezier" && e.button === 0) {
      addBezierPoint(pos.x, pos.y);
      return;
    }

    if (tool === "color") {
      if (e.button === 2 && selection?.pixels) {
        clearSelection();
        return;
      }
      pickColorAt(pos, e);
      setIsDrawing(true);
      return;
    }

    if (e.button === 2) {
      if (selection?.pixels) {
        clearSelection();
        return;
      }
      if (tool === "move" || tool === "rect") return;

      strokeColorRef.current = paintColorFor(e);
      if (tool === "shape") {
        startShape(pos.x, pos.y);
        setIsDrawing(true);
        setLinePreview(null);
        return;
      }
      if (tool === "pen" && e.shiftKey) {
        startLine(pos.x, pos.y);
        setIsDrawing(true);
        return;
      }
      if (tool === "pen" || tool === "fill") {
        setIsDrawing(true);
        drewHistoryRef.current = false;
        applyTool(pos, e);
      }
      return;
    }

    strokeColorRef.current = paintColorFor(e);

    if (e.ctrlKey && tool === "pen") {
      fillAt(pos.x, pos.y, paintColorFor(e));
      return;
    }

    if (e.shiftKey && tool === "pen") {
      startLine(pos.x, pos.y);
      setIsDrawing(true);
      return;
    }

    if (tool === "shape") {
      startShape(pos.x, pos.y);
      setIsDrawing(true);
      setLinePreview(null);
      return;
    }

    if (tool === "rect") {
      setRectPreview(null);
      setRectStart(pos);
      setIsDrawing(true);
      return;
    }

    if (tool === "move" && selection) {
      setIsDrawing(true);
      return;
    }

    setIsDrawing(true);
    drewHistoryRef.current = false;
    applyTool(pos, e);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const pos = getPixelAt(e);
    if (!pos) {
      setCursorPosition(null);
      setCursorLabel(null);
      return;
    }
    setCursorPosition(pos);
    const wrapRect = containerRef.current?.getBoundingClientRect();
    if (wrapRect) {
      setCursorLabel({
        left: e.clientX - wrapRect.left + 14,
        top: e.clientY - wrapRect.top - 10,
        text: `${pos.x}, ${pos.y}`,
      });
    }

    if (shapeStart && tool === "shape") {
      setLinePreview(pos);
      return;
    }

    if (lineStart && tool === "pen") {
      setLinePreview(pos);
      return;
    }

    if (!isDrawing) return;

    if (tool === "rect" && rectStart && isDrawing) {
      const x0 = Math.min(rectStart.x, pos.x);
      const y0 = Math.min(rectStart.y, pos.y);
      const x1 = Math.max(rectStart.x, pos.x);
      const y1 = Math.max(rectStart.y, pos.y);
      setRectPreview({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
      return;
    }

    if (tool === "pen" || tool === "eraser") {
      runCoalescedStroke(e);
      return;
    }
    applyTool(pos, e, e.pointerType === "pen" ? e.pressure : 0.5);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* not captured */
    }
    const pos = getPixelAt(e);
    if (pos && lineStart && tool === "pen") {
      commitLine(
        pos.x,
        pos.y,
        strokeColorRef.current ?? paintColorFor(e),
      );
    }
    if (pos && shapeStart && tool === "shape") {
      commitShape(
        pos.x,
        pos.y,
        strokeColorRef.current ?? paintColorFor(e),
      );
    }
    if (pos && tool === "rect" && rectStart) {
      const x0 = Math.min(rectStart.x, pos.x);
      const y0 = Math.min(rectStart.y, pos.y);
      const x1 = Math.max(rectStart.x, pos.x);
      const y1 = Math.max(rectStart.y, pos.y);
      setSelectionRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    setIsDrawing(false);
    setRectStart(null);
    setRectPreview(null);
    setLinePreview(null);
    drewHistoryRef.current = false;
    strokeColorRef.current = null;
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    setCursorPosition(null);
    setCursorLabel(null);
    handlePointerUp(e);
  };

  return (
    <div ref={containerRef} className="canvas-stage-wrap">
      <div
        className="canvas-stage"
        style={{ transform: `translate(${panX}px, ${panY}px)` }}
      >
        <canvas
          ref={canvasRef}
          className={`pixel-canvas tool-${tool}${tool === "color" && colorSampleArmed ? " color-sample-armed" : ""}`}
          style={{ touchAction: "none" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onPointerCancel={handlePointerUp}
        />
      </div>
      {cursorLabel && (
        <div
          className="canvas-cursor-coords"
          style={{ left: cursorLabel.left, top: cursorLabel.top }}
        >
          {cursorLabel.text}
        </div>
      )}
    </div>
  );
}
