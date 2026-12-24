import { DRILLS } from "@faint-signal/core";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { useAssistant } from "../agent/assistant.tsx";
import type { CaseState } from "../investigation/case-file.ts";
import { caseFile } from "../session.ts";

export const CaseTabs = ({ state }: { state: CaseState }) => {
  const { forget } = useAssistant();
  const open = (index: number): void => {
    forget();
    caseFile.open(DRILLS[index]);
  };
  return (
    <div className="cases">
      <div className="case-tabs" role="tablist" aria-label="Cases">
        {DRILLS.map((drill, i) => (
          <button key={drill.id} type="button" role="tab" aria-selected={drill.id === state.drill.id} data-hint={drill.title} data-hint-side="below" onClick={() => open(i)}>{drill.week}</button>
        ))}
        <button type="button" className="again" aria-label="Start this case again" data-hint="Start this case again" data-hint-side="below" onClick={() => open(DRILLS.indexOf(state.drill))}><ArrowCounterClockwiseIcon size={17} weight="bold" /></button>
      </div>
      <p key={state.drill.id} className="case-line"><strong>{state.drill.title}.</strong> {state.drill.opening}</p>
    </div>
  );
};
