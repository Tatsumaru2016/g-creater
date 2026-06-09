import type { Rgba } from "../types";

const MAX_GPL_COLORS = 256;

/** Parse GIMP Palette (.gpl) text into RGBA swatches. */
export function parseGplPalette(text: string): Rgba[] {
  const colors: Rgba[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (
      !trimmed ||
      trimmed.startsWith("#") ||
      /^GIMP Palette/i.test(trimmed) ||
      /^Name:/i.test(trimmed) ||
      /^Columns:/i.test(trimmed) ||
      /^Created:/i.test(trimmed) ||
      /^Copyright:/i.test(trimmed)
    ) {
      continue;
    }
    const parts = trimmed.split(/\s+/);
    if (parts.length < 3) continue;
    const r = Number(parts[0]);
    const g = Number(parts[1]);
    const b = Number(parts[2]);
    if (
      !Number.isFinite(r) ||
      !Number.isFinite(g) ||
      !Number.isFinite(b) ||
      r < 0 ||
      r > 255 ||
      g < 0 ||
      g > 255 ||
      b < 0 ||
      b > 255
    ) {
      continue;
    }
    colors.push({
      r: Math.round(r),
      g: Math.round(g),
      b: Math.round(b),
      a: 255,
    });
    if (colors.length >= MAX_GPL_COLORS) break;
  }
  return colors;
}

/** Serialize palette swatches to GIMP Palette (.gpl) text. */
export function paletteToGpl(colors: Rgba[], name = "dotcreater"): string {
  const lines = ["GIMP Palette", `Name: ${name}`, "#"];
  for (const c of colors) {
    lines.push(`${c.r} ${c.g} ${c.b}`);
  }
  return lines.join("\n");
}
