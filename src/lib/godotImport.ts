/** Minimal Godot 4.x `.import` sidecar for a PNG texture (copy beside the PNG in res://). */
export function buildGodotTextureImport(
  sourceFileName: string,
  uid = "uid://dotcreater_export",
): string {
  return `[remap]

importer="texture"
type="CompressedTexture2D"
uid="${uid}"
path="res://${sourceFileName}"
metadata={
"vram_texture": false
}

[deps]

source_file="${sourceFileName}"
dest_files=["${sourceFileName}.import"]

[params]

compress/mode=0
compress/high_quality=false
compress/lossy_quality=0.7
compress/hdr_compression=1
compress/normal_map=0
compress/channel_pack=0
mipmaps/generate=false
mipmaps/limit=-1
roughness/mode=0
roughness/src_normal=""
process/fix_alpha_border=true
process/premult_alpha=false
process/normal_map_invert_y=false
process/hdr_as_srgb=false
process/hdr_clamp_exposure=false
process/size_limit=0
detect_3d/compress_to=0
`;
}

export function buildUnityReadmeText(
  locale: "ja" | "en",
  opts: { textureFile: string; jsonFile: string; ppu: number },
): string {
  if (locale === "ja") {
    return [
      "Unity スプライト取り込み（G.creater 書き出し）",
      "",
      "1. spritesheet.png を Assets/Sprites/ などに配置",
      `2. ${opts.jsonFile} を参照し、各 rect を Sprite に分割`,
      `3. Pixels Per Unit は ${opts.ppu}（書き出し時の設定）`,
      "4. pivot は JSON の pivotX / pivotY（ピクセル座標）を Sprite の Pivot に反映",
      "",
      "AnimatedSprite / Animator では animations 配列の spriteNames 順にクリップを組み立ててください。",
      "",
    ].join("\n");
  }
  return [
    "Unity sprite import (G.creater export)",
    "",
    `1. Place ${opts.textureFile} under Assets/Sprites/`,
    `2. Use ${opts.jsonFile} rects to slice sprites`,
    `3. Set Pixels Per Unit to ${opts.ppu}`,
    "4. Map pivotX / pivotY from JSON to each Sprite pivot",
    "",
    "Build animation clips from the animations[].spriteNames order.",
    "",
  ].join("\n");
}

export function buildGodotReadmeText(
  locale: "ja" | "en",
  opts: { textureFile: string; jsonFile: string; godotJson?: string },
): string {
  if (locale === "ja") {
    return [
      "Godot 4 スプライト取り込み（G.creater 書き出し）",
      "",
      `1. ${opts.textureFile} と ${opts.textureFile}.import を同じフォルダに配置（res://）`,
      `2. ${opts.jsonFile} または ${opts.godotJson ?? "spritesheet_godot.json"} の animations を参照`,
      "3. AnimatedSprite2D / SpriteFrames にアニメ名と region を登録",
      "4. 各スプライトの pivot は JSON の pivot（ピクセル）を offset として使用",
      "",
      "※ .import は Godot が再生成する場合があります。初回インポート後にエディタで確認してください。",
      "",
    ].join("\n");
  }
  return [
    "Godot 4 import (G.creater export)",
    "",
    `1. Copy ${opts.textureFile} + ${opts.textureFile}.import into your project (res://)`,
    `2. Read animations from ${opts.godotJson ?? opts.jsonFile}`,
    "3. Assign regions to SpriteFrames / AnimatedSprite2D",
    "",
  ].join("\n");
}
