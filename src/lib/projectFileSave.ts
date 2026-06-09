import {
  GCREAT_FILE_EXTENSION,
  gcreatToBlob,
  serializeProject,
} from "./projectFile";
import {
  SaveCancelledError,
  saveBlobAs,
  supportsNativeFileSave,
  type SaveFileType,
} from "./pngFileSave";
import type { Project } from "../types";

const DB_NAME = "g-creater";
const STORE = "meta";
const HANDLE_KEY = "gcreat-save-handle";

const GCREAT_TYPES: SaveFileType[] = [
  {
    description: "G.creater project",
    accept: { "application/json": [GCREAT_FILE_EXTENSION] },
  },
];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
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

export async function loadPersistedGcreatHandle(): Promise<FileSystemFileHandle | null> {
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

export async function persistGcreatHandle(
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

export async function saveGcreatProject(
  project: Project,
  playFps: number,
  suggestedName: string,
  existingHandle: FileSystemFileHandle | null,
  options?: { forcePicker?: boolean },
): Promise<{ handle: FileSystemFileHandle | null; fileName: string }> {
  const blob = gcreatToBlob(serializeProject(project, playFps));
  const forcePicker = options?.forcePicker ?? false;

  if (!forcePicker && existingHandle && supportsNativeFileSave()) {
    if (await ensureWritePermission(existingHandle)) {
      const writable = await existingHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      await persistGcreatHandle(existingHandle);
      return { handle: existingHandle, fileName: existingHandle.name };
    }
  }

  if (supportsNativeFileSave()) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: GCREAT_TYPES,
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      await persistGcreatHandle(handle);
      return { handle, fileName: handle.name };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new SaveCancelledError();
      }
      throw err;
    }
  }

  const { fileName } = await saveBlobAs(blob, suggestedName, GCREAT_TYPES);
  return { handle: null, fileName };
}
