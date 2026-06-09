import JSZip from "jszip";

import type { ExportPrefs } from "./exportPrefs";
import { prefsForTag } from "./exportPrefs";
import {
  DEFAULT_FRAME_TAG,
  deriveFrameAnimations,
  normalizeFrameTag,
} from "./frameMeta";
import { exportFpsForTag } from "./exportScope";
import { renderProjectToGifBlob } from "./renderGif";
import { buildSpriteSheetZipBlob } from "./spriteSheetBundle";
import type { Frame, Project } from "../types";
import type { SpriteSheetExportOptions } from "./spriteSheet";

export interface ExportAllTagsOptions {
  includeGif: boolean;
  includeSpriteBundle: boolean;
  readmeLocale?: "ja" | "en";
}

function tagFolderName(tag: string): string {
  const safe = normalizeFrameTag(tag).replace(/[^\w-]/g, "_");
  return safe || "default";
}

function spriteOptionsFromPrefs(
  prefs: ExportPrefs,
  fps: number,
): SpriteSheetExportOptions {
  return {
    layout: prefs.layout,
    padding: prefs.padding,
    gridColumns: prefs.gridColumns > 0 ? prefs.gridColumns : undefined,
    includeMetadata: prefs.includeMetadata,
    fps,
    gameExport:
      prefs.includeMetadata &&
      (prefs.exportGodot || prefs.exportUnity || prefs.exportAseprite)
        ? {
            godot: prefs.exportGodot,
            unity: prefs.exportUnity,
            aseprite: prefs.exportAseprite,
            pixelsPerUnit: prefs.unityPpu,
          }
        : undefined,
  };
}

/** ZIP with one folder per animation tag (GIF and/or sprite bundle per tag). */
export async function buildAllTagsExportZip(
  project: Project,
  playFps: number,
  basePrefs: ExportPrefs,
  options: ExportAllTagsOptions,
): Promise<Blob> {
  const groups = deriveFrameAnimations(project.frames).filter(
    (g) => g.frameIndices.length > 0,
  );
  if (groups.length === 0) {
    throw new Error("errors.gifNoFrames");
  }

  const zip = new JSZip();
  const locale = options.readmeLocale ?? "ja";
  const lines =
    locale === "ja"
      ? [
          "G.creater 全タグ一括書き出し",
          "",
          "各フォルダが1アニメタグ分です。",
          options.includeGif ? "- animation.gif … タグ内フレームの GIF" : null,
          options.includeSpriteBundle
            ? "- spritesheet.png + spritesheet.png.import（Godot 常時）+ JSON 等"
            : null,
          "",
        ]
      : [
          "G.creater export — all animation tags",
          "",
          "One folder per tag.",
          options.includeGif ? "- animation.gif" : null,
          options.includeSpriteBundle
            ? "- spritesheet.png + spritesheet.png.import (Godot, always) + JSON etc."
            : null,
          "",
        ];
  zip.file("EXPORT_README.txt", lines.filter(Boolean).join("\n"));

  for (const group of groups) {
    const tag = group.name;
    const folder = tagFolderName(tag);
    const tagFrames: Frame[] = group.frameIndices.map((i) => project.frames[i]);
    const prefs = prefsForTag(basePrefs, tag);
    const fps = exportFpsForTag(project, tag, playFps);

    if (options.includeGif && tagFrames.length > 0) {
      const gifName =
        tag !== DEFAULT_FRAME_TAG ? `${folder}.gif` : "animation.gif";
      const gif = renderProjectToGifBlob(
        project.frames,
        project.width,
        project.height,
        {
          fps,
          repeat: prefs.gifLoop ?? 0,
          frameIndices: group.frameIndices,
          colorMode: project.colorMode,
          palette: project.palette,
        },
      );
      zip.file(`${folder}/${gifName}`, gif);
    }

    if (options.includeSpriteBundle && tagFrames.length > 0) {
      const bundle = await buildSpriteSheetZipBlob(
        tagFrames,
        project.width,
        project.height,
        {
          ...spriteOptionsFromPrefs(prefs, fps),
          readmeLocale: locale,
          includeReadme: true,
          alwaysGodotImport: true,
        },
      );
      const inner = await JSZip.loadAsync(bundle);
      const innerFiles = Object.keys(inner.files);
      for (const path of innerFiles) {
        const entry = inner.files[path];
        if (entry.dir) continue;
        const data = await entry.async("uint8array");
        zip.file(`${folder}/${path}`, data);
      }
    }
  }

  return zip.generateAsync({ type: "blob" });
}
