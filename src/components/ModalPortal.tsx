import { createPortal } from "react-dom";

interface Props {
  open: boolean;
  children: React.ReactNode;
}

/** Renders modals on document.body (avoids fixed-position bugs inside filtered parents). */
export function ModalPortal({ open, children }: Props) {
  if (!open) return null;
  return createPortal(children, document.body);
}
