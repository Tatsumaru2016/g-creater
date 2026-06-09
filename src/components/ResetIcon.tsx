import resetIconUrl from "../assets/reset-icon.png";

type Props = {
  /** パネルが既定位置（ON=緑） */
  active?: boolean;
  className?: string;
};

/** RESET（パネル再配置）ボタン用アイコン */
export function ResetIcon({ active = false, className = "" }: Props) {
  return (
    <img
      src={resetIconUrl}
      alt=""
      aria-hidden
      className={`reset-icon${active ? " reset-icon-on" : " reset-icon-off"} ${className}`.trim()}
      draggable={false}
    />
  );
}
