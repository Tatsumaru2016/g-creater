import type { RefObject } from "react";
import { useEditorStore } from "../store/editorStore";
import { FLOAT_PANEL_DRAG_IGNORE } from "../lib/floatPanelDrag";
import { floatPanelDefaults } from "../lib/floatPanelLayout";
import { usePanelDrag } from "./usePanelDrag";

/** Draggable positioning for the 100% canvas preview panel. */
export function useCaptionDrag(panelRef: RefObject<HTMLElement | null>) {
  const position = useEditorStore((s) => s.previewPosition);
  const setPreviewPosition = useEditorStore((s) => s.setPreviewPosition);
  const resetPreviewPosition = useEditorStore((s) => s.resetPreviewPosition);

  return usePanelDrag(
    panelRef,
    {
      position,
      setPosition: setPreviewPosition,
      resetPosition: resetPreviewPosition,
    },
    floatPanelDefaults.preview100(),
    { ignoreSelector: FLOAT_PANEL_DRAG_IGNORE },
  );
}
