import { DRILLS } from "@faint-signal/core";
import { ArrowCounterClockwiseIcon, BroadcastIcon, CircleNotchIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { useAssistant } from "../agent/assistant.tsx";
import type { CaseState } from "../investigation/case-file.ts";
import { isLiveCase } from "../investigation/live-case.ts";
import { openLiveWeek } from "../own-case/open-case.ts";
import { forgetOwnCase } from "../own-case/remembered.ts";
import { caseFile } from "../session.ts";

interface CaseTabsProps {
  state: CaseState;
  choosing: boolean;
  onChoose: () => void;
}

export const CaseTabs = ({ state, choosing, onChoose }: CaseTabsProps) => {
  const { forget } = useAssistant();
  const open = (index: number): void => {
    forget();
    forgetOwnCase();
    caseFile.open(DRILLS[index]);
  };
  const [fetching, setFetching] = useState<"no" | "yes" | "failed">("no");
  const live = isLiveCase(state);
  const goLive = async (): Promise<void> => {
    setFetching("yes");
    forget();
    setFetching(await openLiveWeek().then(() => "no" as const, () => "failed" as const));
  };
  const LiveIcon = fetching === "yes" ? CircleNotchIcon : BroadcastIcon;
  const again = (): void => {
    forget();
    caseFile.restart();
  };
  return (
    <div className="cases">
      <div className="case-tabs" role="group" aria-label="Cases">
        <span aria-hidden="true">Drill</span>
        {DRILLS.map((drill, i) => (
          <button key={drill.id} type="button" aria-pressed={drill.id === state.drill.id} aria-label={`Drill ${i + 1}, ${drill.title}`} data-hint={drill.title} data-hint-side="below" onClick={() => open(i)}>{i + 1}</button>
        ))}
        <button type="button" className="own-tab" aria-pressed={live} aria-busy={fetching === "yes"} data-hint="Last week in New York, from the city's own records" data-hint-side="below" disabled={fetching === "yes"} onClick={() => void goLive()}><LiveIcon size={17} weight="bold" className={fetching === "yes" ? "spin" : ""} /> Live</button>
        <button type="button" className="own-tab" aria-pressed={state.panel.own && !live} aria-expanded={choosing} onClick={onChoose}>Your own</button>
        <button type="button" className="again" aria-label="Start this case again" data-hint="Start this case again" data-hint-side="below" onClick={again}><ArrowCounterClockwiseIcon size={17} weight="bold" /></button>
      </div>
      {fetching === "failed" && <p className="case-line" role="alert">New York's records did not load. Press Live to try again.</p>}
      <p key={state.drill.id} className="case-line"><strong>{state.drill.title}.</strong> {state.drill.opening}</p>
    </div>
  );
};
