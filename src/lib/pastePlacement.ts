/** Anchor for pasted selection: cursor-centered, else canvas-centered. */
export function pasteSelectionAnchor(
  canvasW: number,
  canvasH: number,
  pasteW: number,
  pasteH: number,
  cursor: { x: number; y: number } | null,
): { x: number; y: number } {
  if (cursor) {
    return {
      x: cursor.x - Math.floor(pasteW / 2),
      y: cursor.y - Math.floor(pasteH / 2),
    };
  }
  return {
    x: Math.floor((canvasW - pasteW) / 2),
    y: Math.floor((canvasH - pasteH) / 2),
  };
}
