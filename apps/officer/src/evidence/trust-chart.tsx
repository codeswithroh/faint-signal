import { useState } from "react";
import { Figure } from "./figure.tsx";
import { CASES, percent } from "./results.ts";

const SIZE = 300;
const PAD = 38;
const [LOW, HIGH] = [0.4, 1];
const TICKS = [0.4, 0.6, 0.8, 1];
const along = (rate: number): number => PAD + ((rate - LOW) / (HIGH - LOW)) * (SIZE - PAD - 14);
const up = (rate: number): number => SIZE - along(rate);
const DOTS = CASES.calibration;

export const TrustChart = () => {
  const [at, setAt] = useState(3);
  const dot = DOTS[at];
  return (
    <Figure
      title="When it says 80%, it is right about 80% of the time."
      note={<>When the desk said <b>{percent(dot.claimed)}</b>, it was right <b>{percent(dot.observed)}</b> of the time, across {dot.runs.toLocaleString("en")} cases.</>}
      numbers={{ head: ["The desk said", "It was right", "Cases"], rows: DOTS.map((row) => [percent(row.claimed), percent(row.observed), row.runs]) }}
    >
      <svg className="trust-chart" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label="Claimed certainty against how often the desk was right">
        {TICKS.map((tick) => (
          <g key={tick}>
            <line className="grid" x1={PAD} x2={SIZE - 14} y1={up(tick)} y2={up(tick)} />
            <text x={PAD - 7} y={up(tick) + 4} textAnchor="end">{percent(tick)}</text>
            <text x={along(tick)} y={SIZE - PAD + 20} textAnchor="middle">{percent(tick)}</text>
          </g>
        ))}
        <line className="ideal" x1={along(LOW)} y1={up(LOW)} x2={along(HIGH)} y2={up(HIGH)} />
        <text className="tag" x={along(0.62)} y={up(0.62) - 12} textAnchor="end">Perfectly honest</text>
        <text className="tag" x={SIZE - 14} y={SIZE - 4} textAnchor="end">What the desk said</text>
        {DOTS.map((row, i) => (
          <g key={row.claimed} className="trust-dot" data-on={i === at} role="button" tabIndex={0} aria-label={`Said ${percent(row.claimed)}, right ${percent(row.observed)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
            <circle className="reach" cx={along(row.claimed)} cy={up(row.observed)} r={20} />
            <circle cx={along(row.claimed)} cy={up(row.observed)} r={i === at ? 10 : 7} />
          </g>
        ))}
      </svg>
    </Figure>
  );
};
