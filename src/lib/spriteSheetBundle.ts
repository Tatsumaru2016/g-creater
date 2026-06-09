import JSZip from "jszip";

import type { Frame } from "../types";
import {
  buildGodotReadmeText,
  buildGodotTextureImport,
  buildUnityReadmeText,
} from "./godotImport";
import {
  buildAsepriteSheetJson,
  buildGodotSpriteJson,
  buildUnitySpriteJson,
} from "./gameExport";
import { rgbaToPngBlob } from "./pixelsToBlob";
import {
  renderSpriteSheetPixels,
  type SpriteSheetExportOptions,
} from "./spriteSheet";

export interface SpriteSheetBundleReadmeOptions {
  locale: "ja" | "en";
  fps: number;
  includeGodot: boolean;
  includeUnity: boolean;
  includeAseprite: boolean;
  unityPpu?: number;
}

function buildReadmeText(opts: SpriteSheetBundleReadmeOptions): string {
  const locale = opts.locale;
  const lines =
    locale === "ja"
      ? [
          "G.creater スプライト書き出しパッケージ",
          "",
          "含まれるファイル:",
          "- spritesheet.png … テクスチャ",
          "- spritesheet.json … 座標・ピボット・アニメ（v2）",
        ]
      : [
          "G.creater sprite export bundle",
          "",
          "Files:",
          "- spritesheet.png — texture",
          "- spritesheet.json — rects, pivots, animations (v2)",
        ];
  if (opts.includeGodot) {
    lines.push(
      locale === "ja"
        ? "- spritesheet.png.import … Godot 4 テクスチャインポート"
        : "- spritesheet.png.import — Godot 4 texture import",
    );
    lines.push(
      locale === "ja"
        ? "- spritesheet_godot.json … Godot 向け"
        : "- spritesheet_godot.json — Godot helper",
    );
    lines.push(
      locale === "ja"
        ? "- GODOT_README.txt … 取り込み手順"
        : "- GODOT_README.txt — import steps",
    );
  }
  if (opts.includeUnity) {
    lines.push(
      locale === "ja"
        ? `- spritesheet_unity.json … Unity 向け（PPU ${opts.unityPpu ?? 100}）`
        : `- spritesheet_unity.json — Unity (PPU ${opts.unityPpu ?? 100})`,
    );
    lines.push(
      locale === "ja"
        ? "- UNITY_README.txt … 取り込み手順"
        : "- UNITY_README.txt — import steps",
    );
  }
  if (opts.includeAseprite) {
    lines.push(
      locale === "ja"
        ? "- spritesheet_aseprite.json … Aseprite 互換"
        : "- spritesheet_aseprite.json — Aseprite",
    );
  }
  lines.push("", `${locale === "ja" ? "既定 FPS" : "Default FPS"}: ${opts.fps}`, "");
  if (opts.includeGodot) {
    lines.push(
      locale === "ja"
        ? "詳細は GODOT_README.txt を参照してください。"
        : "See GODOT_README.txt for Godot 4 steps.",
    );
  }
  if (opts.includeUnity) {
    lines.push(
      locale === "ja"
        ? "詳細は UNITY_README.txt を参照してください。"
        : "See UNITY_README.txt for Unity steps.",
    );
  }
  lines.push("");
  return lines.join("\n");
}

export async function buildSpriteSheetZipBlob(
  frames: Frame[],
  frameWidth: number,
  frameHeight: number,
  options: SpriteSheetExportOptions & {
    readmeLocale?: "ja" | "en";
    includeReadme?: boolean;
    /** Include spritesheet.png.import even when Godot JSON export is off */
    alwaysGodotImport?: boolean;
  },
): Promise<Blob> {
  const { pixels, meta } = renderSpriteSheetPixels(
    frames,
    frameWidth,
    frameHeight,
    options,
  );
  const png = await rgbaToPngBlob(pixels, meta.sheetWidth, meta.sheetHeight);
  const baseName = "spritesheet";
  const textureFileName = `${baseName}.png`;
  const zip = new JSZip();
  zip.file(textureFileName, png);

  const gameOpts = {
    textureFileName,
    fps: options.fps ?? 8,
    pixelsPerUnit: options.gameExport?.pixelsPerUnit,
  };

  if (options.includeMetadata) {
    zip.file(`${baseName}.json`, JSON.stringify(meta, null, 2));
  }

  const game = options.gameExport;
  const locale = options.readmeLocale ?? "ja";

  if (options.alwaysGodotImport || game?.godot) {
    zip.file(
      `${textureFileName}.import`,
      buildGodotTextureImport(textureFileName),
    );
  }

  if (game?.godot) {
    zip.file(
      `${baseName}_godot.json`,
      JSON.stringify(buildGodotSpriteJson(meta, frames, gameOpts), null, 2),
    );
    zip.file(
      "GODOT_README.txt",
      buildGodotReadmeText(locale, {
        textureFile: textureFileName,
        jsonFile: `${baseName}.json`,
        godotJson: `${baseName}_godot.json`,
      }),
    );
  } else if (options.alwaysGodotImport) {
    zip.file(
      "GODOT_README.txt",
      buildGodotReadmeText(locale, {
        textureFile: textureFileName,
        jsonFile: `${baseName}.json`,
      }),
    );
  }
  if (game?.unity) {
    zip.file(
      `${baseName}_unity.json`,
      JSON.stringify(buildUnitySpriteJson(meta, frames, gameOpts), null, 2),
    );
    zip.file(
      "UNITY_README.txt",
      buildUnityReadmeText(locale, {
        textureFile: textureFileName,
        jsonFile: `${baseName}.json`,
        ppu: game.pixelsPerUnit ?? 100,
      }),
    );
  }
  if (game?.aseprite) {
    zip.file(
      `${baseName}_aseprite.json`,
      JSON.stringify(buildAsepriteSheetJson(meta, frames, gameOpts), null, 2),
    );
  }

  if (options.includeReadme !== false) {
    zip.file(
      "EXPORT_README.txt",
      buildReadmeText({
        locale: options.readmeLocale ?? "ja",
        fps: gameOpts.fps,
        includeGodot: !!game?.godot,
        includeUnity: !!game?.unity,
        includeAseprite: !!game?.aseprite,
        unityPpu: game?.pixelsPerUnit,
      }),
    );
  }

  return zip.generateAsync({ type: "blob" });
}
