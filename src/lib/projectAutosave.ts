import {
  deserializeProject,
  gcreatToBlob,
  parseGcreatJson,
  serializeProject,
  type GcreatFileV1,
} from "./projectFile";
import type { Project } from "../types";

const DB_NAME = "dotcreater-project";
const DB_VERSION = 1;
const STORE = "kv";
const AUTOSAVE_KEY = "autosave-v1";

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

async function idbGet(key: string): Promise<string | null> {
  if (!("indexedDB" in window)) return null;
  try {
    const db = await openDb();
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve((req.result as string) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet(key: string, value: string): Promise<void> {
  if (!("indexedDB" in window)) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  if (!("indexedDB" in window)) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function writeProjectAutosave(
  project: Project,
  playFps: number,
): Promise<void> {
  const json = JSON.stringify(serializeProject(project, playFps));
  await idbSet(AUTOSAVE_KEY, json);
}

export async function readProjectAutosave(): Promise<{
  project: Project;
  playFps?: number;
  savedAt: string;
} | null> {
  const raw = await idbGet(AUTOSAVE_KEY);
  if (!raw) return null;
  try {
    const file = parseGcreatJson(raw);
    const { project, playFps } = deserializeProject(file);
    return { project, playFps, savedAt: file.savedAt };
  } catch {
    return null;
  }
}

export async function clearProjectAutosave(): Promise<void> {
  await idbDelete(AUTOSAVE_KEY);
}

export function readGcreatFile(file: File): Promise<GcreatFileV1> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(parseGcreatJson(String(reader.result ?? "")));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("errors.projectLoadFailed"));
    reader.readAsText(file);
  });
}

export async function readGcreatBlob(blob: Blob): Promise<GcreatFileV1> {
  return parseGcreatJson(await blob.text());
}

export { gcreatToBlob };
