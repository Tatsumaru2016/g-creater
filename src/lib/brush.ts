import type { Rgba } from "../types";

export type BrushSize = 1 | 2 | 3;
export type SymmetryMode = "off" | "h" | "v" | "hv";

const BRUSH_OFFSETS: Record<BrushSize, { dx: number; dy: number }[]> = {
  1: [{ dx: 0, dy: 0 }],
  2: [
    { dx: 0, dy: 0 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 1, dy: 1 },
  ],
  3: [
    { dx: -1, dy: -1 },
    { dx: 0, dy: -1 },
    { dx: 1, dy: -1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 0 },
    { dx: 1, dy: 0 },
    { dx: -1, dy: 1 },
    { dx: 0, dy: 1 },
    { dx: 1, dy: 1 },
  ],
};

export function brushStampOffsets(size: BrushSize): { dx: number; dy: number }[] {
  return BRUSH_OFFSETS[size];
}

/** Unique canvas coordinates for brush + symmetry. */
export function paintTargets(
  x: number,
  y: number,
  canvasW: number,
  canvasH: number,
  brushSize: BrushSize,
  symmetry: SymmetryMode,
): { x: number; y: number }[] {
  const seen = new Set<string>();
  const out: { x: number; y: number }[] = [];
  const add = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= canvasW || py >= canvasH) return;
    const key = `${px},${py}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ x: px, y: py });
  };

  const bases: { x: number; y: number }[] = [{ x, y }];
  if (symmetry === "h" || symmetry === "hv") {
    bases.push({ x: canvasW - 1 - x, y });
  }
  if (symmetry === "v" || symmetry === "hv") {
    bases.push({ x, y: canvasH - 1 - y });
  }
  if (symmetry === "hv") {
    bases.push({ x: canvasW - 1 - x, y: canvasH - 1 - y });
  }

  for (const base of bases) {
    for (const { dx, dy } of brushStampOffsets(brushSize)) {
      add(base.x + dx, base.y + dy);
    }
  }
  return out;
}

export function cycleBrushSize(current: BrushSize): BrushSize {
  if (current === 1) return 2;
  if (current === 2) return 3;
  return 1;
}

export function cycleSymmetry(current: SymmetryMode): SymmetryMode {
  const order: SymmetryMode[] = ["off", "h", "v", "hv"];
  const i = order.indexOf(current);
  return order[(i + 1) % order.length]!;
}
