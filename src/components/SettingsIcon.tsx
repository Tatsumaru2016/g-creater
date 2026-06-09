import settingsIconUrl from "../assets/settings-icon.png";

type Props = {
  /** 設定パネル表示中（ON=緑） */
  active?: boolean;
  className?: string;
};

/** 設定ボタン用アイコン（ON=緑 / OFF=グレー） */
export function SettingsIcon({ active = false, className = "" }: Props) {
  return (
    <img
      src={settingsIconUrl}
      alt=""
      aria-hidden
      className={`settings-icon${active ? " settings-icon-on" : " settings-icon-off"} ${className}`.trim()}
      draggable={false}
    />
  );
}
