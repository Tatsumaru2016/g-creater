/** Display scale: 1 = one screen pixel per canvas pixel. */
export const MIN_ZOOM = 0.0625;
export const MAX_ZOOM = 64;
export const ZOOM_STEP_RATIO = 1.25;

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.max(
    MIN_ZOOM,
    Math.min(MAX_ZOOM, Number.parseFloat(zoom.toFixed(3))),
  );
}

export function nudgeZoomValue(current: number, delta: number): number {
  if (delta === 0) return current;
  const next =
    delta > 0 ? current * ZOOM_STEP_RATIO : current / ZOOM_STEP_RATIO;
  return clampZoom(next);
}

/** Default zoom when creating a project (roughly ~512px on the long edge). */
export function autoZoomForCanvas(width: number, height: number): number {
  return clampZoom(512 / Math.max(width, height, 1));
}

/** Fit canvas pixel dimensions inside the viewport (accounting for padding / rulers). */
export function zoomToFitViewport(
  canvasW: number,
  canvasH: number,
  viewportW: number,
  viewportH: number,
  padding = 96,
): number {
  const innerW = Math.max(1, viewportW - padding);
  const innerH = Math.max(1, viewportH - padding);
  return clampZoom(Math.min(innerW / canvasW, innerH / canvasH));
}
