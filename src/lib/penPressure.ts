import type { Rgba } from "../types";

/** Map stylus pressure (0–1) to draw strength. */
export function pressureStrength(
  pressure: number,
  enabled: boolean,
): number {
  if (!enabled) return 1;
  const p = Number.isFinite(pressure) ? pressure : 0.5;
  const clamped = Math.max(0.05, Math.min(1, p));
  return clamped;
}

export function applyPressureToColor(color: Rgba, strength: number): Rgba {
  if (strength >= 0.999) return color;
  return {
    ...color,
    a: Math.round(color.a * strength),
  };
}
