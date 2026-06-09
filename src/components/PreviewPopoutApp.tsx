import { useEffect, useRef } from "react";
import { compositeFrame } from "../lib/composite";
import { blitPixelsToCanvas } from "../lib/pixelCanvasDisplay";
import { POPOUT_CHANNEL } from "../lib/popoutChannel";
import type { GcreatFileV1 } from "../lib/projectFile";
import { deserializeProject } from "../lib/projectFile";

type PopoutMsg = { type: "frame"; file: GcreatFileV1 };

export function PreviewPopoutApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ch =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(POPOUT_CHANNEL)
        : null;
    if (!ch) return;

    ch.onmessage = (ev: MessageEvent<PopoutMsg>) => {
      if (ev.data?.type !== "frame") return;
      const { project } = deserializeProject(ev.data.file);
      const frame = project.frames[project.currentFrameIndex];
      const el = canvasRef.current;
      if (!el || !frame) return;
      const comp = compositeFrame(frame, project.width, project.height);
      blitPixelsToCanvas(el, comp, project.width, project.height, {
        displayScale: 1,
      });
      el.style.width = `${Math.min(320, project.width * 4)}px`;
      el.style.height = `${Math.min(320, project.height * 4)}px`;
    };

    return () => ch.close();
  }, []);

  return (
    <div className="popout-preview-shell">
      <p className="popout-preview-hint">G.creater — Live preview</p>
      <canvas ref={canvasRef} className="popout-preview-canvas" />
    </div>
  );
}

export { POPOUT_CHANNEL };
