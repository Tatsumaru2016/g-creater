import { useEffect } from "react";
import { notifyError } from "../lib/notify";
import { playbackFrameIndices } from "../lib/playback";
import { useEditorStore } from "../store/editorStore";
import { useShortcutStore } from "../store/shortcutStore";
import { useUiThemeStore } from "../store/uiThemeStore";

export function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT"
      ) {
        return;
      }

      const store = useEditorStore.getState();
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        store.redo();
        return;
      }
      if (mod && key === "s") {
        e.preventDefault();
        if (e.shiftKey) void store.saveProjectAs();
        else void store.saveProject();
        return;
      }
      if (mod && e.shiftKey && key === "o") {
        e.preventDefault();
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".gcreat,application/json";
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            await store.importProjectFile(file);
          } catch (err) {
            notifyError(err);
          }
        };
        input.click();
        return;
      }
      if (mod && key === "o") {
        e.preventDefault();
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/png,image/*";
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            await store.importPngToActiveLayer(file);
          } catch (err) {
            notifyError(err);
          }
        };
        input.click();
        return;
      }
      if (mod && key === "a") {
        e.preventDefault();
        store.selectAll();
        return;
      }
      if (mod && key === "c") {
        e.preventDefault();
        void store.copySelectionToClipboard();
        return;
      }
      if (mod && key === "x") {
        e.preventDefault();
        void store.cutSelection();
        return;
      }
      if (mod && key === "v") {
        e.preventDefault();
        void store.pasteFromClipboard();
        return;
      }
      if (mod && e.shiftKey && key === "d") {
        e.preventDefault();
        store.duplicateFrame();
        return;
      }

      if (e.key === " " && !mod && !e.altKey) {
        e.preventDefault();
        const indices = playbackFrameIndices(
          store.project.frames,
          store.project.currentFrameIndex,
          store.playScopedToTag,
        );
        if (indices.length >= 2) {
          store.setPlaying(!store.isPlaying);
        }
        return;
      }

      if (!mod && !e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        store.nudgeCurrentFrame(-1);
        return;
      }
      if (!mod && !e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        store.nudgeCurrentFrame(1);
        return;
      }

      // ブラウザUIの拡大縮小ではなく、キャンバスズームのみを操作する
      if (e.ctrlKey && (key === "+" || key === "=" || key === "add")) {
        e.preventDefault();
        store.nudgeZoom(1);
        return;
      }
      if (e.ctrlKey && (key === "-" || key === "subtract")) {
        e.preventDefault();
        store.nudgeZoom(-1);
        return;
      }
      if (e.ctrlKey && key === "0") {
        e.preventDefault();
        store.fitCanvasToView();
        return;
      }

      if (e.key === "?" && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        useUiThemeStore.getState().toggleShortcutsHelp();
        return;
      }

      const actions = useShortcutStore.getState().resolvedActionKeys();
      if (!e.ctrlKey && !e.altKey) {
        if (key === actions.zoomOut) {
          store.nudgeZoom(-1);
          return;
        }
        if (key === actions.zoomIn) {
          store.nudgeZoom(1);
          return;
        }
        if (key === actions.swapColors) {
          store.swapColors();
          return;
        }
        if (key === actions.transparent) {
          store.setTransparent();
          return;
        }
        if (key === actions.toggleOnion) {
          store.toggleOnionSkin();
          return;
        }
      }

      const tool = useShortcutStore.getState().keyToToolMap()[key];
      if (tool && !e.ctrlKey && !e.altKey) {
        store.setTool(tool);
      }

      if (e.key === "Escape" && store.selectedFrameIndices.length > 1) {
        e.preventDefault();
        store.clearFrameMultiSelect();
        return;
      }
      if (e.key === "Escape" && useUiThemeStore.getState().shortcutsHelpOpen) {
        e.preventDefault();
        useUiThemeStore.getState().setShortcutsHelpOpen(false);
        return;
      }
      if (e.key === "Escape" && store.aiCorrectionPreview) {
        e.preventDefault();
        store.cancelAiCorrectionPreview();
        return;
      }
      if (e.key === "Escape" && store.selection) {
        e.preventDefault();
        store.clearSelection();
        return;
      }
      if (e.key === "Enter" && store.aiCorrectionPreview) {
        e.preventDefault();
        store.commitAiCorrectionPreview();
        return;
      }
      if (e.key === "Enter" && store.selection?.pixels) {
        e.preventDefault();
        store.commitSelection();
        return;
      }
      if (
        e.key === "Delete" &&
        !e.ctrlKey &&
        !e.altKey &&
        store.selection?.pixels
      ) {
        e.preventDefault();
        store.deleteSelection();
        return;
      }

      if (e.shiftKey && !e.ctrlKey && !e.altKey && store.selection?.pixels) {
        if (key === "h") {
          e.preventDefault();
          store.flipSelectionHorizontal();
          return;
        }
        if (key === "v") {
          e.preventDefault();
          store.flipSelectionVertical();
          return;
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      // Always block browser page zoom.
      e.preventDefault();

      // Apply zoom only when wheel is used over canvas viewport.
      const target = e.target as Element | null;
      if (!target?.closest(".canvas-viewport")) return;
      const store = useEditorStore.getState();
      store.nudgeZoom(e.deltaY < 0 ? 1 : -1);
    };

    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("wheel", onWheel, { capture: true });
    };
  }, []);
}
