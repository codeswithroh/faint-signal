import { DRILLS } from "@faint-signal/core";
import { ArrowCounterClockwiseIcon, FolderPlusIcon } from "@phosphor-icons/react";
import { useAssistant } from "../agent/assistant.tsx";
import type { CaseState } from "../investigation/case-file.ts";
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
  const again = (): void => {
    forget();
    caseFile.restart();
  };
  return (
    <div className="cases">
      <div className="case-tabs" role="tablist" aria-label="Cases">
        <span aria-hidden="true">Drill</span>
        {DRILLS.map((drill, i) => (
          <button key={drill.id} type="button" role="tab" aria-selected={drill.id === state.drill.id} aria-label={`Drill ${i + 1}, ${drill.title}`} data-hint={drill.title} data-hint-side="below" onClick={() => open(i)}>{i + 1}</button>
        ))}
        <button type="button" className="own-tab" role="tab" aria-selected={state.panel.own} aria-expanded={choosing} onClick={onChoose}><FolderPlusIcon size={17} weight="bold" /> Your own</button>
        <button type="button" className="again" aria-label="Start this case again" data-hint="Start this case again" data-hint-side="below" onClick={again}><ArrowCounterClockwiseIcon size={17} weight="bold" /></button>
      </div>
      <p key={state.drill.id} className="case-line"><strong>{state.drill.title}.</strong> {state.drill.opening}</p>
    </div>
  );
};
