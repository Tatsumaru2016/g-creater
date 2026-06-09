import { create } from "zustand";

export type ToastKind = "info" | "error" | "success";

export interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, kind?: ToastKind) => void;
  dismiss: (id: string) => void;
}

let toastSeq = 0;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, kind = "info") => {
    const id = `toast-${++toastSeq}`;
    set((s) => ({
      toasts: [...s.toasts, { id, message, kind }].slice(-5),
    }));
    window.setTimeout(() => {
      useToastStore.getState().dismiss(id);
    }, kind === "error" ? 6000 : kind === "success" ? 2800 : 4000);
  },
  dismiss: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
