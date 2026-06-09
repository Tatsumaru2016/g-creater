import type { CSSProperties } from "react";
import { rgbaToCss, rgbaToHexRgb, type Rgba } from "./color";
import { hsvToRgb } from "./hsvColor";

export function rgbChannelGradient(
  channel: "r" | "g" | "b",
  color: Rgba,
): string {
  const { r, g, b } = color;
  if (channel === "r") {
    return `linear-gradient(90deg, rgb(0,${g},${b}), rgb(255,${g},${b}))`;
  }
  if (channel === "g") {
    return `linear-gradient(90deg, rgb(${r},0,${b}), rgb(${r},255,${b}))`;
  }
  return `linear-gradient(90deg, rgb(${r},${g},0), rgb(${r},${g},255))`;
}

export function hsvHueGradient(): string {
  return "linear-gradient(90deg, red, yellow, lime, cyan, blue, magenta, red)";
}

export function hsvSaturationGradient(h: number, v: number): string {
  const low = rgbaToHexRgb(hsvToRgb(h, 0, v));
  const high = rgbaToHexRgb(hsvToRgb(h, 100, v));
  return `linear-gradient(90deg, ${low}, ${high})`;
}

export function hsvValueGradient(h: number, s: number): string {
  const low = rgbaToHexRgb(hsvToRgb(h, s, 0));
  const high = rgbaToHexRgb(hsvToRgb(h, s, 100));
  return `linear-gradient(90deg, ${low}, ${high})`;
}

export function alphaSliderStyle(color: Rgba): CSSProperties {
  const opaque = rgbaToCss({ ...color, a: 255 });
  return {
    backgroundImage: `linear-gradient(90deg, transparent, ${opaque}), repeating-conic-gradient(#6a6a6a 0% 25%, #9a9a9a 0% 50%)`,
    backgroundSize: "auto, 8px 8px",
  };
}
