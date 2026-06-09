import exportMenuIconUrl from "../assets/export-menu-icon.png";

type Props = {
  className?: string;
};

/** 書き出し・PNG保存ボタン用アイコン */
export function ExportMenuIcon({ className = "" }: Props) {
  return (
    <img
      src={exportMenuIconUrl}
      alt=""
      aria-hidden
      className={`export-menu-icon ${className}`.trim()}
      draggable={false}
    />
  );
}
