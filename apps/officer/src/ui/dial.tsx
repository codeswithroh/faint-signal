import type { Answer, Level } from "@faint-signal/core";
import { levelText, meaningOf } from "@faint-signal/core";
import type { KeyboardEvent, PointerEvent } from "react";
import "./dial.css";

const LEVELS: readonly Level[] = [0, 1, 2, 3];
const FILLS = ["var(--white)", "var(--sand)", "var(--peach)", "var(--red)"];
const SLICE = Math.PI / LEVELS.length;
const at = (angle: number, radius: number): string => `${(60 - Math.cos(angle) * radius).toFixed(2)} ${(62 - Math.sin(angle) * radius).toFixed(2)}`;

const slicePath = (level: number): string => {
  const [start, end] = [level * SLICE, (level + 1) * SLICE];
  return `M${at(start, 52)}A52 52 0 0 1 ${at(end, 52)}L${at(end, 30)}A30 30 0 0 0 ${at(start, 30)}Z`;
};

const needleTurn = (answer: Answer): number => (answer === null ? -90 : (answer + 0.5) * 45 - 90);

interface DialProps {
  answer: Answer;
  size?: number;
  onSet?: (level: Level) => void;
  label?: string;
  plain?: boolean;
}

export const Dial = ({ answer, size = 120, onSet, label, plain }: DialProps) => {
  const pick = (event: PointerEvent<SVGSVGElement>): void => {
    if (!onSet || (event.type === "pointermove" && !event.buttons)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * 120 - 60;
    const y = 62 - ((event.clientY - box.top) / box.height) * 76;
    const angle = Math.PI - Math.atan2(Math.max(0.01, y), x);
    onSet(Math.min(3, Math.max(0, Math.floor(angle / SLICE))) as Level);
  };
  const step = (event: KeyboardEvent): void => {
    const change = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!onSet || !change) return;
    event.preventDefault();
    onSet(Math.min(3, Math.max(0, (answer ?? 0) + change)) as Level);
  };
  const reading = `${levelText(answer)}, ${meaningOf(answer)}`;
  const slider = onSet ? { role: "slider", tabIndex: 0, "aria-valuemin": 0, "aria-valuemax": 3, "aria-valuenow": answer ?? 0, "aria-valuetext": reading } : { role: "img" };
  return (
    <svg className={`dial${onSet ? " settable" : ""}`} viewBox="0 0 120 76" width={size} {...slider} aria-label={label ? `${label}: ${reading}` : reading} onPointerDown={pick} onPointerMove={pick} onKeyDown={step}>
      {LEVELS.map((level) => (
        <path key={level} d={slicePath(level)} fill={answer !== null && level <= answer ? FILLS[level] : "var(--paper)"} />
      ))}
      <g className="needle" style={{ rotate: `${needleTurn(answer)}deg` }}>
        <path d="M58 62 60 18 62 62Z" />
      </g>
      <circle cx="60" cy="62" r="5" />
      {!plain && <text x="60" y="50">{answer ?? "–"}</text>}
    </svg>
  );
};
