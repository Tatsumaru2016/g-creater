import { useState } from "react";

import { DEFAULT_CANVAS_SIZE } from "../lib/canvasSizes";

import { limits } from "../lib/featureGate";
import { PROJECT_TEMPLATES } from "../lib/projectTemplates";

import { useTranslation } from "../hooks/useTranslation";

import { useEditorStore } from "../store/editorStore";

import { CanvasSizePicker } from "./CanvasSizePicker";

import { ModalPortal } from "./ModalPortal";

import type { TranslationKey } from "../i18n/types";



interface Props {

  open: boolean;

  onClose: () => void;

}



function templateLabelKey(id: string): TranslationKey {

  return `modals.template.${id}` as TranslationKey;

}



export function NewProjectModal({ open, onClose }: Props) {

  const { t } = useTranslation();

  const newProject = useEditorStore((s) => s.newProject);

  const [w, setW] = useState(DEFAULT_CANVAS_SIZE);

  const [h, setH] = useState(DEFAULT_CANVAS_SIZE);



  return (

    <ModalPortal open={open}>

      <div className="modal-overlay" onClick={onClose} role="presentation">

        <div

          className="modal-card modal-card-panel"

          onClick={(e) => e.stopPropagation()}

          role="dialog"

          aria-labelledby="new-project-title"

        >

          <header className="modal-header">

            <h2 id="new-project-title">{t("modals.newCanvas")}</h2>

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

            <h3 className="modal-subheading">{t("modals.templatesTitle")}</h3>

            <div className="preset-grid preset-grid-4">

              {PROJECT_TEMPLATES.filter(
                (tmpl) =>
                  tmpl.width <= limits().maxCanvasSize &&
                  tmpl.height <= limits().maxCanvasSize,
              ).map((tmpl) => (

                <button

                  key={tmpl.id}

                  type="button"

                  className={`preset-chip ${w === tmpl.width && h === tmpl.height ? "active" : ""}`}

                  onClick={() => {

                    setW(tmpl.width);

                    setH(tmpl.height);

                  }}

                >

                  {t(templateLabelKey(tmpl.id))}

                </button>

              ))}

            </div>



            <CanvasSizePicker

              initialW={DEFAULT_CANVAS_SIZE}

              initialH={DEFAULT_CANVAS_SIZE}

              w={w}

              h={h}

              hint={t("modals.newCanvasHint")}

              submitLabel={t("modals.newCanvasSubmit")}

              onDimensionsChange={(nextW, nextH) => {

                setW(nextW);

                setH(nextH);

              }}

              onSubmit={(width, height) => {

                newProject(width, height);

                onClose();

              }}

            />

          </div>



          <footer className="modal-footer">

            <button type="button" className="btn ghost" onClick={onClose}>

              {t("common.cancel")}

            </button>

          </footer>

        </div>

      </div>

    </ModalPortal>

  );

}

