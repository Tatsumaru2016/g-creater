const DB_NAME = "g-creater";
const DB_VERSION = 1;
const STORE = "meta";
const HANDLE_KEY = "png-save-handle";

export function supportsNativeFileSave(): boolean {
  return typeof window !== "undefined" && "showSaveFilePicker" in window;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPersistedSaveHandle(): Promise<FileSystemFileHandle | null> {
  if (!("indexedDB" in window)) return null;
  try {
    const db = await openDb();
    return await new Promise<FileSystemFileHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemFileHandle) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function persistSaveHandle(
  handle: FileSystemFileHandle | null,
): Promise<void> {
  if (!("indexedDB" in window)) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    if (handle) store.put(handle, HANDLE_KEY);
    else store.delete(HANDLE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function ensureWritePermission(
  handle: FileSystemFileHandle,
): Promise<boolean> {
  if ((await handle.queryPermission({ mode: "writable" })) === "granted") {
    return true;
  }
  return (await handle.requestPermission({ mode: "writable" })) === "granted";
}

async function writeBlobToHandle(
  handle: FileSystemFileHandle,
  blob: Blob,
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(blob);
  await writable.close();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function downloadTextFile(content: string, filename: string): void {
  downloadBlob(new Blob([content], { type: "application/json" }), filename);
}

export type SaveFileType = {
  description: string;
  accept: Record<string, string[]>;
};

/** Save with picker (does not reuse PNG overwrite handle). */
export async function saveBlobAs(
  blob: Blob,
  suggestedName: string,
  types: SaveFileType[],
): Promise<{ fileName: string }> {
  if (supportsNativeFileSave()) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types,
      });
      await writeBlobToHandle(handle, blob);
      return { fileName: handle.name };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new SaveCancelledError();
      }
      throw err;
    }
  }

  downloadBlob(blob, suggestedName);
  return { fileName: suggestedName };
}

export class SaveCancelledError extends Error {
  constructor() {
    super("errors.saveCancelled");
    this.name = "SaveCancelledError";
  }
}

export interface SavePngResult {
  handle: FileSystemFileHandle | null;
  fileName: string;
  usedNativeSave: boolean;
}

/**
 * Save PNG; reuses `existingHandle` when possible. Opens picker on first save or when forced.
 */
export async function savePngBlob(
  blob: Blob,
  suggestedName: string,
  existingHandle: FileSystemFileHandle | null,
  options?: { forcePicker?: boolean },
): Promise<SavePngResult> {
  const forcePicker = options?.forcePicker ?? false;

  if (!forcePicker && existingHandle && supportsNativeFileSave()) {
    if (await ensureWritePermission(existingHandle)) {
      await writeBlobToHandle(existingHandle, blob);
      await persistSaveHandle(existingHandle);
      return {
        handle: existingHandle,
        fileName: existingHandle.name,
        usedNativeSave: true,
      };
    }
  }

  if (supportsNativeFileSave()) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: "PNG image",
            accept: { "image/png": [".png"] },
          },
        ],
      });
      await writeBlobToHandle(handle, blob);
      await persistSaveHandle(handle);
      return {
        handle,
        fileName: handle.name,
        usedNativeSave: true,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new SaveCancelledError();
      }
      throw err;
    }
  }

  downloadBlob(blob, suggestedName);
  return {
    handle: null,
    fileName: suggestedName,
    usedNativeSave: false,
  };
}
