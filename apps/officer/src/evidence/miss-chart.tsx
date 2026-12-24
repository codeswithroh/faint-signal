import type { Cause } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT } from "@faint-signal/core";
import { useState } from "react";
import { CAUSE_LOOK } from "../ui/causes.ts";
import { Figure } from "./figure.tsx";
import { CASES, percent } from "./results.ts";

type Outcome = Cause | "unsettled";
const OUTCOMES: readonly Outcome[] = [...CAUSES, "unsettled"];
const nameOf = (outcome: Outcome): string => (outcome === "unsettled" ? "Not settled" : CAUSE_TEXT[outcome].name);
const totalOf = (truth: Cause): number => OUTCOMES.reduce((sum, outcome) => sum + CASES.confusion[truth][outcome], 0);
const shareOf = (truth: Cause, outcome: Outcome): number => CASES.confusion[truth][outcome] / totalOf(truth);

export const MissChart = () => {
  const [[truth, outcome], setCell] = useState<[Cause, Outcome]>(["contagion", "coincidence"]);
  return (
    <Figure
      title="Its weak spot is illness passed from person to person."
      note={<>Of the towns where the cause was <b>{CAUSE_TEXT[truth].name.toLowerCase()}</b>, the desk ended on <b>{nameOf(outcome).toLowerCase()}</b> in <b>{percent(shareOf(truth, outcome))}</b>.</>}
      numbers={{ head: ["Real cause", ...OUTCOMES.map(nameOf)], rows: CAUSES.map((cause) => [CAUSE_TEXT[cause].name, ...OUTCOMES.map((end) => percent(shareOf(cause, end)))]) }}
    >
      <div className="misses">
        <span className="corner">Real cause</span>
        {OUTCOMES.map((end) => <span key={end} className="miss-head">{nameOf(end)}</span>)}
        {CAUSES.map((cause) => {
          const CauseIcon = CAUSE_LOOK[cause].icon;
          return [
            <span key={cause} className="miss-name"><CauseIcon size={18} weight="fill" /> {CAUSE_TEXT[cause].name}</span>,
            ...OUTCOMES.map((end) => {
              const share = shareOf(cause, end);
              const ink = end === cause ? "var(--teal)" : end === "unsettled" ? "var(--sand)" : "var(--red)";
              return (
                <button key={`${cause}-${end}`} type="button" aria-pressed={cause === truth && end === outcome} aria-label={`${CAUSE_TEXT[cause].name} ended as ${nameOf(end)}, ${percent(share)}`} onPointerEnter={() => setCell([cause, end])} onFocus={() => setCell([cause, end])}>
                  <i style={{ background: ink, scale: Math.sqrt(share) }} /><b>{percent(share)}</b>
                </button>
              );
            }),
          ];
        })}
      </div>
    </Figure>
  );
};
