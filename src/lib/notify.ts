import { translateError } from "../i18n/runtime";
import { useToastStore } from "../store/toastStore";

export function notifyInfo(message: string): void {
  useToastStore.getState().push(message, "info");
}

export function notifySuccess(message: string): void {
  useToastStore.getState().push(message, "success");
}

export function notifyError(err: unknown): void {
  useToastStore.getState().push(translateError(err), "error");
}
