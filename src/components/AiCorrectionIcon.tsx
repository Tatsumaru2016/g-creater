import aiIconUrl from "../assets/ai-correction-icon.png";

type Props = {
  enabled?: boolean;
  className?: string;
};

/** AI補正ボタン用アイコン（ON=緑 / OFF=グレー） */
export function AiCorrectionIcon({ enabled = false, className = "" }: Props) {
  return (
    <img
      src={aiIconUrl}
      alt=""
      aria-hidden
      className={`ai-correction-icon${enabled ? " ai-correction-icon-on" : " ai-correction-icon-off"} ${className}`.trim()}
      draggable={false}
    />
  );
}
