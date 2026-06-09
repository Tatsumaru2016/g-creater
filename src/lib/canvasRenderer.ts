type RedrawFn = () => void;

let mainCanvasRedraw: RedrawFn | null = null;
let rulerRedraw: RedrawFn | null = null;

export function registerMainCanvasRedraw(fn: RedrawFn | null): void {
  mainCanvasRedraw = fn;
}

export function registerRulerRedraw(fn: RedrawFn | null): void {
  rulerRedraw = fn;
}

function flushRedraw(fn: RedrawFn | null): void {
  const run = () => fn?.();
  run();
  queueMicrotask(run);
  requestAnimationFrame(() => {
    run();
    requestAnimationFrame(run);
  });
}

/** Force main canvas to repaint immediately. */
export function flushCanvasRedraw(): void {
  flushRedraw(mainCanvasRedraw);
}

/** Force ruler overlay to repaint (e.g. after programmatic scroll). */
export function flushRulerRedraw(): void {
  flushRedraw(rulerRedraw);
}
