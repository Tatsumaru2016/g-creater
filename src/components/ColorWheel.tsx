import { useCallback, useEffect, useRef } from "react";
import { hsvToRgb, rgbToHsv, type Hsv } from "../lib/hsvColor";
import type { Rgba } from "../types";

/** 描画解像度（CSS サイズと同じ） */
const SIZE = 180;
/** 外周の色相リングの太さ */
const RING = 20;

interface WheelGeometry {
  cx: number;
  cy: number;
  outerR: number;
  halfSq: number;
  sqLeft: number;
  sqTop: number;
  sqSize: number;
  ringMarkerR: number;
}

function getGeometry(): WheelGeometry {
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const outerR = SIZE / 2 - 1;
  const innerR = outerR - RING;
  const halfSq = innerR * 0.92;
  const sqSize = halfSq * 2;
  return {
    cx,
    cy,
    outerR,
    halfSq,
    sqLeft: cx - halfSq,
    sqTop: cy - halfSq,
    sqSize,
    ringMarkerR: outerR - RING / 2,
  };
}

function createHueGradient(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
): CanvasGradient {
  const g = ctx.createConicGradient(-Math.PI / 2, cx, cy);
  for (let i = 0; i <= 360; i += 15) {
    const { r, g: gb, b } = hsvToRgb(i, 100, 100);
    g.addColorStop(i / 360, `rgb(${r},${gb},${b})`);
  }
  return g;
}

function drawSvSquare(
  ctx: CanvasRenderingContext2D,
  g: WheelGeometry,
  hue: number,
) {
  const size = Math.floor(g.sqSize);
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = (x / (size - 1)) * 100;
      const v = (1 - y / (size - 1)) * 100;
      const { r, g: gb, b } = hsvToRgb(hue, s, v);
      const i = (y * size + x) * 4;
      data[i] = r;
      data[i + 1] = gb;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, Math.floor(g.sqLeft), Math.floor(g.sqTop));
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#222";
  ctx.stroke();
}

function drawMarkers(ctx: CanvasRenderingContext2D, hsv: Hsv, g: WheelGeometry) {
  const angle = (hsv.h * Math.PI) / 180 - Math.PI / 2;
  const hx = g.cx + g.ringMarkerR * Math.cos(angle);
  const hy = g.cy + g.ringMarkerR * Math.sin(angle);
  drawMarker(ctx, hx, hy, 4);

  const sx = g.sqLeft + (hsv.s / 100) * g.sqSize;
  const sy = g.sqTop + (1 - hsv.v / 100) * g.sqSize;
  drawMarker(ctx, sx, sy, 3.5);
}

function drawWheel(ctx: CanvasRenderingContext2D, hsv: Hsv) {
  const g = getGeometry();
  ctx.clearRect(0, 0, SIZE, SIZE);

  ctx.fillStyle = createHueGradient(ctx, g.cx, g.cy);
  ctx.beginPath();
  ctx.arc(g.cx, g.cy, g.outerR, 0, Math.PI * 2);
  ctx.fill();

  drawSvSquare(ctx, g, hsv.h);

  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(
    Math.floor(g.sqLeft) + 0.5,
    Math.floor(g.sqTop) + 0.5,
    Math.floor(g.sqSize) - 1,
    Math.floor(g.sqSize) - 1,
  );

  drawMarkers(ctx, hsv, g);
}

function pickColor(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
  current: Hsv,
): Hsv | null {
  const rect = canvas.getBoundingClientRect();
  const px = ((clientX - rect.left) / rect.width) * SIZE;
  const py = ((clientY - rect.top) / rect.height) * SIZE;
  const g = getGeometry();
  const dx = px - g.cx;
  const dy = py - g.cy;
  const dist = Math.hypot(dx, dy);

  const inSquare =
    px >= g.sqLeft &&
    px <= g.sqLeft + g.sqSize &&
    py >= g.sqTop &&
    py <= g.sqTop + g.sqSize;

  if (inSquare) {
    const s = ((px - g.sqLeft) / g.sqSize) * 100;
    const v = (1 - (py - g.sqTop) / g.sqSize) * 100;
    return {
      h: current.h,
      s: Math.max(0, Math.min(100, s)),
      v: Math.max(0, Math.min(100, v)),
    };
  }

  if (dist <= g.outerR + 1) {
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    return {
      h: (angle + 360) % 360,
      s: current.s,
      v: current.v,
    };
  }

  return null;
}

interface Props {
  color: Rgba;
  onChange: (rgb: Pick<Rgba, "r" | "g" | "b">) => void;
}

export function ColorWheel({ color, onChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hsvRef = useRef(rgbToHsv(color.r, color.g, color.b));
  const lastHueDrawn = useRef(hsvRef.current.h);

  useEffect(() => {
    hsvRef.current = rgbToHsv(color.r, color.g, color.b);
  }, [color.r, color.g, color.b]);

  const redraw = useCallback((hsv: Hsv) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawWheel(ctx, hsv);
    lastHueDrawn.current = hsv.h;
  }, []);

  useEffect(() => {
    const hsv = rgbToHsv(color.r, color.g, color.b);
    hsvRef.current = hsv;
    redraw(hsv);
  }, [color.r, color.g, color.b, redraw]);

  const applyPick = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const picked = pickColor(canvas, clientX, clientY, hsvRef.current);
      if (!picked) return;
      hsvRef.current = picked;
      const rgb = hsvToRgb(picked.h, picked.s, picked.v);
      onChange(rgb);
      redraw(picked);
    },
    [onChange, redraw],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    applyPick(e.clientX, e.clientY);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    applyPick(e.clientX, e.clientY);
  };

  return (
    <canvas
      ref={canvasRef}
      className="color-wheel"
      width={SIZE}
      height={SIZE}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      aria-label="Color wheel"
    />
  );
}
