export type AiCorrectionId =
  | "smoothLine"
  | "closeOutline"
  | "fillLeak"
  | "suggestAa"
  | "optimizePalette"
  | "removeNoise"
  | "tileSeam"
  | "alignCheck"
  | "lightInterpolate";

export const AI_CORRECTION_ORDER: AiCorrectionId[] = [
  "smoothLine",
  "closeOutline",
  "fillLeak",
  "suggestAa",
  "optimizePalette",
  "removeNoise",
  "tileSeam",
  "alignCheck",
  "lightInterpolate",
];

export type AiCorrectionFn = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
) => Uint8ClampedArray;
