import { useCallback, useRef, useState, type CSSProperties, type RefObject } from "react";
import { markFloatPanelsCustomized } from "../lib/restoreFloatPanelLayout";



const EDGE_PAD = 8;

const DRAG_THRESHOLD = 4;



const ANCHOR_RESET: CSSProperties = {

  right: "auto",

  bottom: "auto",

};



export interface PanelDragBinding {

  position: { x: number; y: number } | null;

  setPosition: (pos: { x: number; y: number }) => void;

  resetPosition: () => void;

}



function measurePanel(panel: HTMLElement) {

  const rect = panel.getBoundingClientRect();

  return { width: rect.width, height: rect.height };

}



function applyPanelPosition(panel: HTMLElement, pos: { x: number; y: number }) {

  panel.style.left = `${pos.x}px`;

  panel.style.top = `${pos.y}px`;

  panel.style.right = "auto";

  panel.style.bottom = "auto";

}



function clearPanelInlinePosition(panel: HTMLElement) {

  panel.style.left = "";

  panel.style.top = "";

  panel.style.right = "";

  panel.style.bottom = "";

}



export function usePanelDrag(

  panelRef: RefObject<HTMLElement | null>,

  binding: PanelDragBinding,

  defaultStyle: CSSProperties,

  options?: {

    ignoreSelector?: string;

  },

): {

  positionStyle: CSSProperties;

  onCaptionPointerDown: (e: React.PointerEvent) => void;

  wasDraggedRef: React.RefObject<boolean>;

} {

  const { position, setPosition } = binding;

  const wasDraggedRef = useRef(false);

  const isDraggingRef = useRef(false);

  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);



  const displayPos = dragPos ?? position;



  const manualStyle: CSSProperties | null =

    displayPos != null

      ? {

          left: displayPos.x,

          top: displayPos.y,

          ...ANCHOR_RESET,

        }

      : null;



  const positionStyle: CSSProperties = {

    ...(manualStyle ?? { ...defaultStyle, ...ANCHOR_RESET }),

  };



  const onCaptionPointerDown = useCallback(

    (e: React.PointerEvent) => {

      if (e.button !== 0) return;

      if (

        options?.ignoreSelector &&

        (e.target as HTMLElement).closest(options.ignoreSelector)

      ) {

        return;

      }



      const panel = panelRef.current;

      const bounds = panel?.offsetParent as HTMLElement | null;

      if (!panel || !bounds) return;



      e.preventDefault();

      wasDraggedRef.current = false;

      isDraggingRef.current = true;

      panel.setPointerCapture(e.pointerId);



      const boundsRect = bounds.getBoundingClientRect();

      const panelRect = panel.getBoundingClientRect();

      const grabOffsetX = e.clientX - panelRect.left;

      const grabOffsetY = e.clientY - panelRect.top;

      const lastPosRef = { current: { x: 0, y: 0 } };

      const dragActivatedRef = { current: false };



      const clamp = (left: number, top: number) => {

        const { width: panelW, height: panelH } = measurePanel(panel);

        const maxLeft = Math.max(

          EDGE_PAD,

          boundsRect.width - panelW - EDGE_PAD,

        );

        const maxTop = Math.max(

          EDGE_PAD,

          boundsRect.height - panelH - EDGE_PAD,

        );

        return {

          x: Math.max(EDGE_PAD, Math.min(maxLeft, left)),

          y: Math.max(EDGE_PAD, Math.min(maxTop, top)),

        };

      };



      const placeAtPointer = (clientX: number, clientY: number) => {

        const left = clientX - grabOffsetX - boundsRect.left;

        const top = clientY - grabOffsetY - boundsRect.top;

        return clamp(left, top);

      };



      const startPos = clamp(

        panelRect.left - boundsRect.left,

        panelRect.top - boundsRect.top,

      );

      lastPosRef.current = startPos;



      const onMove = (ev: PointerEvent) => {

        const dx = ev.clientX - e.clientX;

        const dy = ev.clientY - e.clientY;

        if (

          !wasDraggedRef.current &&

          (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD)

        ) {

          wasDraggedRef.current = true;

        }

        if (!dragActivatedRef.current && !wasDraggedRef.current) return;

        if (!dragActivatedRef.current) {

          dragActivatedRef.current = true;

          setDragPos(lastPosRef.current);

        }

        const pos = placeAtPointer(ev.clientX, ev.clientY);

        lastPosRef.current = pos;

        applyPanelPosition(panel, pos);

      };



      const finish = (ev: PointerEvent) => {

        isDraggingRef.current = false;

        panel.releasePointerCapture(ev.pointerId);

        panel.removeEventListener("pointermove", onMove);

        panel.removeEventListener("pointerup", finish);

        panel.removeEventListener("pointercancel", finish);



        if (dragActivatedRef.current) {

          const finalPos = lastPosRef.current;

          setPosition(finalPos);

          setDragPos(null);

          clearPanelInlinePosition(panel);

          markFloatPanelsCustomized();

        }

      };



      panel.addEventListener("pointermove", onMove);

      panel.addEventListener("pointerup", finish);

      panel.addEventListener("pointercancel", finish);

    },

    [panelRef, setPosition, options?.ignoreSelector],

  );



  return {

    positionStyle,

    onCaptionPointerDown,

    wasDraggedRef,

  };

}

