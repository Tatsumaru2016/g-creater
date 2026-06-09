import { useEffect, useState, type ReactNode, type SVGProps } from "react";
import type { ToolId } from "../types";

type IconProps = SVGProps<SVGSVGElement>;

function IconBase({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={26}
      height={26}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

/** ペン（鉛筆） */
export function IconPen(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M15 3l2 2-9 9-3 1 1-3 9-9z" />
      <path d="M5 15l2 2" />
    </IconBase>
  );
}

/** 消しゴム（斜めの角形＋下の線） */
export function IconEraser(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 14l5-5 8 8-5 5z" />
      <path d="M4 16h12" />
    </IconBase>
  );
}

/** 塗りつぶし（ペイントバケツ） */
export function IconFill(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 3v3.5" />
      <path d="M5 16h10" />
      <path d="M6.5 9L10 5.5l3.5 3.5c-1.3 2.3-3.5 3.5-3.5 3.5S7.8 11.3 6.5 9z" />
    </IconBase>
  );
}

/** スポイト */
export function IconEyedropper(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4.5 16.5c1.8-1.8 4.2-4.2 6.5-6.5 2-2 3.2-1.2 4.2-.2s1.8 2.2-.2 4.2c-2.3 2.3-4.7 4.7-6.5 6.5" />
      <path d="M15 4l1.5 1.5" />
      <circle cx="5" cy="16" r="1.25" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function IconLine(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 15L15 5" />
      <circle cx="5" cy="15" r="1.25" fill="currentColor" stroke="none" />
      <circle cx="15" cy="5" r="1.25" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function IconShapes(props: IconProps) {
  return (
    <IconBase {...props}>
      {/* 知恵の輪っぽく、重なりすぎない配置 */}
      {/* circle (top-right) */}
      <circle cx="14.2" cy="6.6" r="2.8" />
      {/* square (bottom-left) */}
      <rect x="3.8" y="11.2" width="6.6" height="6.6" rx="0.6" />
      {/* triangle (center) */}
      <path d="M9.9 5.2l4.6 8.1H5.3l4.6-8.1z" />
    </IconBase>
  );
}

export function IconCircle(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="10" cy="10" r="6.5" />
    </IconBase>
  );
}

export function IconRectShape(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="5" y="5.5" width="10" height="9" rx="0.5" />
    </IconBase>
  );
}

export function IconEllipse(props: IconProps) {
  return (
    <IconBase {...props}>
      <ellipse cx="10" cy="10" rx="6.5" ry="4.5" />
    </IconBase>
  );
}

export function IconSelect(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4.5" y="4.5" width="11" height="11" rx="0.5" strokeDasharray="2.5 2" />
      <path d="M4.5 4.5h2.5v2.5M15.5 4.5h-2.5v2.5M4.5 15.5h2.5v-2.5M15.5 15.5h-2.5v-2.5" />
    </IconBase>
  );
}

export function IconMove(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10 4.5v11M4.5 10h11" />
      <path d="M10 4.5l-1.8 1.8M10 4.5l1.8 1.8M10 15.5l-1.8-1.8M10 15.5l1.8-1.8M4.5 10l1.8-1.8M4.5 10l1.8 1.8M15.5 10l-1.8-1.8M15.5 10l-1.8 1.8" />
    </IconBase>
  );
}

export function IconUndo(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 7H3v3" />
      <path d="M4 10a6 6 0 1 1 1 4" />
    </IconBase>
  );
}

export function IconRedo(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M14 7h3v3" />
      <path d="M16 10a6 6 0 1 0-1 4" />
    </IconBase>
  );
}

export function IconGrid(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 4h12v12H4z" />
      <path d="M10 4v12M4 10h12" />
    </IconBase>
  );
}

export function IconZoomIn(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="8.5" cy="8.5" r="4.5" />
      <path d="M12 12l4 4" />
      <path d="M8.5 6.5v4M6.5 8.5h4" />
    </IconBase>
  );
}

export function IconZoomOut(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="8.5" cy="8.5" r="4.5" />
      <path d="M12 12l4 4" />
      <path d="M6.5 8.5h4" />
    </IconBase>
  );
}

export function IconCenterCanvas(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="10" cy="10" r="5.5" />
      <path d="M10 2.5v3M10 14.5v3M2.5 10h3M14.5 10h3" />
      <circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function IconRulerX(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3.5" y="4.5" width="13" height="11" rx="1" />
      <path d="M5.5 7.5v3M8.5 7.5v2M11.5 7.5v3M14.5 7.5v2" />
      <path d="M10 4.5v11" />
    </IconBase>
  );
}

export function IconRulerY(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4.5" y="3.5" width="11" height="13" rx="1" />
      <path d="M7.5 5.5h3M7.5 8.5h2M7.5 11.5h3M7.5 14.5h2" />
      <path d="M4.5 10h11" />
    </IconBase>
  );
}

export function IconFlipH(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10 3v14" />
      <path d="M5 7l-2 3 2 3M15 7l2 3-2 3" />
    </IconBase>
  );
}

export function IconFlipV(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3 10h14" />
      <path d="M7 5l3-2 3 2M7 15l3 2 3-2" />
    </IconBase>
  );
}

/** Selection region flip (box + arrows). */
export function IconFlipSelH(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="5" width="12" height="10" rx="1" />
      <path d="M10 5v10" />
      <path d="M6.5 9l1.5 1.5 1.5-1.5M13.5 9l-1.5 1.5-1.5-1.5" />
    </IconBase>
  );
}

export function IconFlipSelV(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="5" y="4" width="10" height="12" rx="1" />
      <path d="M5 10h10" />
      <path d="M9 6.5l1.5 1.5-1.5 1.5M9 13.5l1.5-1.5-1.5-1.5" />
    </IconBase>
  );
}

export function IconPlay(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 4l10 6-10 6V4z" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function IconPause(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="5" y="4" width="3" height="12" fill="currentColor" stroke="none" />
      <rect x="12" y="4" width="3" height="12" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10 4v12M4 10h12" />
    </IconBase>
  );
}

export function IconDuplicate(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="7" y="7" width="9" height="9" rx="1" />
      <path d="M4 13V5a1 1 0 0 1 1-1h8" />
    </IconBase>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 6h10M8 6V4h4v2M7 6l1 10h4l1-10" />
    </IconBase>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M5 10.5l3 3 7-7" />
    </IconBase>
  );
}

export function IconCancel(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 6l8 8M14 6l-8 8" />
    </IconBase>
  );
}

export function IconExport(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10 3v10M6 9l4 4 4-4" />
      <path d="M4 17h12" />
    </IconBase>
  );
}

/** フォルダ（読み込み・フォルダ取込） */
export function IconFolder(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3 8.5a1 1 0 0 1 1-1h4.3l1.7 2h7.5a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5z" />
      <path d="M3 8.5V7a1 1 0 0 1 1-1h5l1.7 2H16a1 1 0 0 1 1 1v0.5" />
    </IconBase>
  );
}

export function IconImport(props: IconProps) {
  return <IconFolder {...props} />;
}

/** 新規（角折れ付き用紙） */
export function IconNew(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M6 3h5.2L15 6.8V17H6V3z" />
      <path d="M11.2 3v3.8H15" />
    </IconBase>
  );
}

export function IconLayers(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10 3L3 7l7 4 7-4-7-4z" />
      <path d="M3 11l7 4 7-4" />
      <path d="M3 15l7 4 7-4" />
    </IconBase>
  );
}

export function IconPalette(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="10" cy="10" r="7" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7" r="1" fill="currentColor" stroke="none" />
      <circle cx="13" cy="11" r="1" fill="currentColor" stroke="none" />
    </IconBase>
  );
}

export function IconSparkles(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M10 2v4M10 14v4M2 10h4M14 10h4" />
      <path d="M5 5l2.5 2.5M12.5 12.5L15 15M15 5l-2.5 2.5M7.5 12.5L5 15" />
    </IconBase>
  );
}

const TOOL_ICONS: Record<ToolId, (p: IconProps) => ReactNode> = {
  pen: IconPen,
  eraser: IconEraser,
  fill: IconFill,
  color: IconEyedropper,
  shape: IconShapes,
  rect: IconSelect,
  move: IconMove,
};

const TOOL_IMAGE_ICONS: Partial<Record<ToolId, string>> = {
  pen: "/tool-icons/tool_icon01.png",
  eraser: "/tool-icons/tool_icon02.png",
  fill: "/tool-icons/tool_icon04.png",
  color: "/tool-icons/tool_icon05.png",
};

export function ToolIcon({ id, ...props }: IconProps & { id: ToolId }) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    setImageFailed(false);
  }, [id]);

  const imageSrc = TOOL_IMAGE_ICONS[id];
  // Preload to detect missing assets (mask-image has no onError).
  useEffect(() => {
    if (!imageSrc) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      setImageFailed(false);
    };
    img.onerror = () => {
      if (!alive) return;
      setImageFailed(true);
    };
    img.src = imageSrc;
    return () => {
      alive = false;
    };
  }, [imageSrc]);

  if (imageSrc && !imageFailed) {
    return (
      <span
        aria-hidden
        className="tool-icon-image tool-icon-image--mask"
        style={{ ["--tool-icon-src" as never]: `url(${imageSrc})` } as never}
      />
    );
  }

  const C = TOOL_ICONS[id];
  return <C {...props} />;
}
