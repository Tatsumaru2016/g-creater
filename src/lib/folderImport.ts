import {
  normalizeFrameTag,
  parseFilenameMeta,
} from "./frameMeta";
import {
  frameNameFromFile,
  isImageFile,
  MAX_FOLDER_IMPORT_COUNT,
} from "./imageFiles";

export { MAX_FOLDER_IMPORT_COUNT };

export interface FolderImportEntry {
  file: File;
  displayName: string;
  tag: string;
  /** Folder path tag or filename-derived tag */
  tagSource: "folder" | "filename" | "default";
}

export interface FolderImportPreview {
  entries: FolderImportEntry[];
  skippedDeep: number;
  skippedNonImage: number;
  truncated: number;
}

function pathParts(file: File): string[] {
  return file.webkitRelativePath.replace(/\\/g, "/").split("/").filter(Boolean);
}

/** Subfolder name as tag: `root/walk/01.png` → walk */
export function tagFromFolderPath(file: File): string | undefined {
  const parts = pathParts(file);
  if (parts.length >= 3) {
    return normalizeFrameTag(parts[parts.length - 2]);
  }
  return undefined;
}

function entryFromFile(file: File): FolderImportEntry | null {
  if (!isImageFile(file)) return null;
  const parts = pathParts(file);
  if (parts.length > 3) return null;

  const folderTag = tagFromFolderPath(file);
  const fileMeta = parseFilenameMeta(file.name);
  const tag = folderTag ?? fileMeta.tag ?? "default";
  const tagSource: FolderImportEntry["tagSource"] = folderTag
    ? "folder"
    : fileMeta.tag
      ? "filename"
      : "default";

  return {
    file,
    displayName: fileMeta.name || frameNameFromFile(file.name),
    tag,
    tagSource,
  };
}

function sortEntries(entries: FolderImportEntry[]): FolderImportEntry[] {
  const tagOrder: string[] = [];
  const tagRank = new Map<string, number>();
  for (const e of entries) {
    if (!tagRank.has(e.tag)) {
      tagRank.set(e.tag, tagOrder.length);
      tagOrder.push(e.tag);
    }
  }
  return [...entries].sort((a, b) => {
    const ta = tagRank.get(a.tag) ?? 0;
    const tb = tagRank.get(b.tag) ?? 0;
    if (ta !== tb) return ta - tb;
    return a.file.name.localeCompare(b.file.name, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

/** Build import preview from directory pick (supports one-level subfolders as tags). */
export function buildFolderImportPreview(
  files: File[],
  maxCount = MAX_FOLDER_IMPORT_COUNT,
): FolderImportPreview {
  let skippedDeep = 0;
  let skippedNonImage = 0;
  const raw: FolderImportEntry[] = [];

  for (const file of files) {
    const parts = pathParts(file);
    if (parts.length > 3) {
      skippedDeep++;
      continue;
    }
    const entry = entryFromFile(file);
    if (!entry) {
      skippedNonImage++;
      continue;
    }
    raw.push(entry);
  }

  const sorted = sortEntries(raw);
  let truncated = 0;
  let entries = sorted;
  if (sorted.length > maxCount) {
    truncated = sorted.length - maxCount;
    entries = sorted.slice(0, maxCount);
  }

  return { entries, skippedDeep, skippedNonImage, truncated };
}

/** @deprecated Use buildFolderImportPreview */
export function pickTopLevelFolderImages(files: File[]) {
  const preview = buildFolderImportPreview(files);
  return {
    images: preview.entries.map((e) => e.file),
    skippedSubfolder: preview.skippedDeep,
    skippedNonImage: preview.skippedNonImage,
  };
}
