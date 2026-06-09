import { useEffect, useRef, useState } from "react";
import { analyzeLayerSuggestions } from "../lib/aiCorrections/analyze";
import type { AiCorrectionSuggestion } from "../lib/aiCorrections/analyze";
import { AI_CORRECTION_ORDER, type AiCorrectionId } from "../lib/aiCorrections/types";
import { useAiCorrectionStore } from "../store/aiCorrectionStore";
import { useEditorStore } from "../store/editorStore";

const ANALYZE_DEBOUNCE_MS = 400;

function readActiveLayerPixels() {
  const p = useEditorStore.getState().project;
  const frame = p.frames[p.currentFrameIndex];
  const layer = frame?.layers.find((l) => l.id === p.activeLayerId);
  if (!layer) return null;
  return {
    pixels: layer.pixels,
    width: p.width,
    height: p.height,
    layerId: layer.id,
    frameIndex: p.currentFrameIndex,
  };
}

function layerBounds(
  pixels: Uint8ClampedArray,
  w: number,
  h: number,
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = pixels[(y * w + x) * 4 + 3];
      if (a === 0) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0 || maxY < 0) return null;
  return { minX, minY, maxX, maxY };
}

export function useAiCorrectionSuggestions(): {
  suggestions: AiCorrectionSuggestion[];
  dismiss: (id: AiCorrectionId) => void;
} {
  const enabled = useAiCorrectionStore((s) => s.enabled);
  const frameIndex = useEditorStore((s) => s.project.currentFrameIndex);
  const activeLayerId = useEditorStore((s) => s.project.activeLayerId);
  const [suggestions, setSuggestions] = useState<AiCorrectionSuggestion[]>([]);
  const [dismissed, setDismissed] = useState<Set<AiCorrectionId>>(new Set());
  const dismissedRef = useRef(dismissed);
  dismissedRef.current = dismissed;
  const contextKeyRef = useRef("");

  const contextKey = `${frameIndex}:${activeLayerId}`;

  useEffect(() => {
    if (contextKey !== contextKeyRef.current) {
      contextKeyRef.current = contextKey;
      setDismissed(new Set());
    }
  }, [contextKey]);

  useEffect(() => {
    if (!enabled) {
      setSuggestions([]);
      return;
    }

    let timer = 0;
    const run = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const layer = readActiveLayerPixels();
        if (!layer) {
          setSuggestions([]);
          return;
        }
        const found = analyzeLayerSuggestions(
          layer.pixels,
          layer.width,
          layer.height,
        );
        const project = useEditorStore.getState().project;
        const frame = project.frames[project.currentFrameIndex];
        const layerIdx = frame.layers.findIndex((l) => l.id === project.activeLayerId);
        if (layerIdx >= 0) {
          const prev = project.frames[project.currentFrameIndex - 1];
          const next = project.frames[project.currentFrameIndex + 1];
          const curLayer = frame.layers[layerIdx];

          if (prev?.layers[layerIdx] && curLayer) {
            const curB = layerBounds(curLayer.pixels, project.width, project.height);
            const prevB = layerBounds(
              prev.layers[layerIdx].pixels,
              project.width,
              project.height,
            );
            if (curB && prevB) {
              const curCx = (curB.minX + curB.maxX) / 2;
              const curCy = (curB.minY + curB.maxY) / 2;
              const prevCx = (prevB.minX + prevB.maxX) / 2;
              const prevCy = (prevB.minY + prevB.maxY) / 2;
              const drift = Math.round(Math.abs(prevCx - curCx) + Math.abs(prevCy - curCy));
              if (drift >= 2) found.push({ id: "alignCheck", count: drift });
            }
          }
          if (prev?.layers[layerIdx] && next?.layers[layerIdx]) {
            found.push({ id: "lightInterpolate", count: 1 });
          }
        }

        const uniq = new Map<AiCorrectionId, AiCorrectionSuggestion>();
        for (const s of found) {
          if (!uniq.has(s.id)) uniq.set(s.id, s);
        }
        const ordered = AI_CORRECTION_ORDER.flatMap((id) => {
          const s = uniq.get(id);
          return s ? [s] : [];
        });
        const hidden = dismissedRef.current;
        setSuggestions(ordered.filter((s) => !hidden.has(s.id)));
      }, ANALYZE_DEBOUNCE_MS);
    };

    run();
    const unsub = useEditorStore.subscribe(run);
    return () => {
      unsub();
      window.clearTimeout(timer);
    };
  }, [enabled, contextKey]);

  const dismiss = (id: AiCorrectionId) => {
    setDismissed((prev) => new Set(prev).add(id));
    setSuggestions((list) => list.filter((s) => s.id !== id));
  };

  return { suggestions, dismiss };
}
