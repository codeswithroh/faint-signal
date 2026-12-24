import type { Belief, Cause } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT, DECISION } from "@faint-signal/core";
import { CAUSE_LOOK } from "./causes.ts";
import "./belief-bars.css";

const percent = (value: number): number => Math.round(value * 100);

interface BeliefBarsProps {
  belief: Belief;
  ghost?: Belief | null;
  onPick?: (cause: Cause) => void;
}

export const BeliefBars = ({ belief, ghost }: BeliefBarsProps) => {
  const top = CAUSES.reduce((best, cause) => (belief[cause] > belief[best] ? cause : best));
  return (
    <ul className="belief" style={{ "--bar": DECISION.confident } as object}>
      {CAUSES.map((cause) => {
        const { icon: CauseIcon, fill } = CAUSE_LOOK[cause];
        return (
          <li key={cause} data-cause={cause} data-percent={percent(belief[cause])} className={cause === top ? "top" : ""} data-hint={CAUSE_TEXT[cause].line}>
            <span className="belief-name"><CauseIcon size={18} weight={cause === top ? "fill" : "regular"} /> {CAUSE_TEXT[cause].name}</span>
            <output>{percent(belief[cause])}%</output>
            <span className="belief-track">
              <i style={{ scale: `${belief[cause]} 1`, background: fill }} />
              {ghost && <b style={{ left: `${ghost[cause] * 100}%` }} />}
            </span>
          </li>
        );
      })}
    </ul>
  );
};
