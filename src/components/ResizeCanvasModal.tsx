import { useRef, useState, type MouseEvent } from "react";

import { flushSync } from "react-dom";

import { clampCanvasSize, isValidCanvasSize } from "../lib/canvasSizes";

import { useTranslation } from "../hooks/useTranslation";

import { CanvasSizePicker, getClampedDimensions } from "./CanvasSizePicker";

import { ModalPortal } from "./ModalPortal";

import { useEditorStore } from "../store/editorStore";



interface Props {

  onClose: () => void;

}



/** Mounted only while open — fresh draft state every time. */

export function ResizeCanvasModal({ onClose }: Props) {

  const { t } = useTranslation();

  const initial = useEditorStore.getState().project;

  const [draftW, setDraftW] = useState(initial.width);

  const [draftH, setDraftH] = useState(initial.height);

  const applyingRef = useRef(false);



  const onDraftChange = (nw: number, nh: number) => {

    setDraftW(nw);

    setDraftH(nh);

  };



  const runApply = (rawW: number, rawH: number) => {

    if (applyingRef.current) return;

    const width = clampCanvasSize(rawW);

    const height = clampCanvasSize(rawH);

    if (!isValidCanvasSize(width, height)) return;



    applyingRef.current = true;

    flushSync(() => onClose());

    useEditorStore
      .getState()
      .resizeCanvas(width, height, { adjustZoom: false, recenter: true });

    applyingRef.current = false;

  };



  const apply = (e: MouseEvent<HTMLButtonElement>) => {

    e.preventDefault();

    e.stopPropagation();

    runApply(draftW, draftH);

  };



  const dims = getClampedDimensions(draftW, draftH);



  return (

    <ModalPortal open={true}>

      <div className="modal-overlay" onClick={onClose} role="presentation">

        <div

          className="modal-card modal-card-panel"

          onClick={(e) => e.stopPropagation()}

          role="dialog"

          aria-labelledby="resize-canvas-title"

        >

          <header className="modal-header">

            <h2 id="resize-canvas-title">{t("modals.resizeCanvas")}</h2>

            <button

              type="button"

              className="icon-btn ghost"

              onClick={onClose}

              aria-label={t("common.close")}

            >

              ×

            </button>

          </header>



          <div className="modal-body">

            <CanvasSizePicker

              initialW={initial.width}

              initialH={initial.height}

              w={draftW}

              h={draftH}

              hideSubmit

              hint={t("modals.resizeHint")}

              submitLabel={t("modals.resizeSubmit")}

              onDimensionsChange={onDraftChange}

              onSubmit={(w, h) => runApply(w, h)}

            />

          </div>



          <footer className="modal-footer">

            <button type="button" className="btn ghost" onClick={onClose}>

              {t("common.cancel")}

            </button>

            <button type="button" className="btn primary" onClick={apply}>

              {t("modals.resizeSubmit")} ({dims.w}×{dims.h})

            </button>

          </footer>

        </div>

      </div>

    </ModalPortal>

  );

}


