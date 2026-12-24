import type { PartnerId } from "@faint-signal/core";
import { DECISION, PARTNERS, describeQuestion } from "@faint-signal/core";
import { CaretLeftIcon, CaretRightIcon, FileTextIcon, MinusIcon, PaperPlaneTiltIcon, PlusIcon } from "@phosphor-icons/react";
import { strongestObjection } from "../investigation/objection.ts";
import { nameIn, questionsOf } from "../investigation/panel.ts";
import { caseFile } from "../session.ts";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { Usefulness } from "./question-row.tsx";
import type { Desk } from "./use-desk.ts";

const Ticket = ({ desk, partner }: { desk: Desk; partner: PartnerId }) => {
  const { state, picks, setPicks, setFocus } = desk;
  const member = state.panel.members[partner];
  const open = questionsOf(member).filter((question) => !(question.id in state.opened));
  const chosen = picks[partner];
  const TicketIcon = PARTNER_ICON[partner];
  const best = [...open].sort((a, b) => caseFile.bitsFor(b.id) - caseFile.bitsFor(a.id))[0];
  const set = (id: string | undefined): void => setPicks((now) => ({ ...now, [partner]: id }));
  const turn = (step: number): void => {
    const at = open.findIndex((question) => question.id === chosen);
    set(open[(at + step + open.length) % open.length].id);
  };
  const name = nameIn(state.panel, partner);
  if (!member) return <li className="ticket" data-absent="true"><p><TicketIcon size={17} weight="fill" /> {name}</p>Not in this case</li>;
  return (
    <li className="ticket" data-on={!!chosen}>
      <p><TicketIcon size={17} weight="fill" /> {name}</p>
      {chosen ? (
        <>
          <button type="button" className="ticket-text" key={chosen} onClick={() => setFocus(partner)} data-hint="See every question here">{describeQuestion(chosen).short}</button>
          <div className="ticket-foot">
            <Usefulness bits={caseFile.bitsFor(chosen)} />
            {open.length > 1 && <><button type="button" aria-label="Previous question" onClick={() => turn(-1)}><CaretLeftIcon size={15} weight="bold" /></button><button type="button" aria-label="Next question" onClick={() => turn(1)}><CaretRightIcon size={15} weight="bold" /></button></>}
            <button type="button" aria-label={`Leave out ${name}`} data-hint="Leave out" onClick={() => set(undefined)}><MinusIcon size={15} weight="bold" /></button>
          </div>
        </>
      ) : (
        <button type="button" className="ticket-add" disabled={!best} onClick={() => set(best.id)}><PlusIcon size={16} weight="bold" /> {best ? "Ask something" : "All asked"}</button>
      )}
    </li>
  );
};

export const RoundTray = ({ desk, onRead }: { desk: Desk; onRead: () => void }) => {
  const { state, busy, picks, ask, finding, answered } = desk;
  const chosen = PARTNERS.filter((id) => picks[id]).length;
  const number = state.rounds.filter((round) => round.after).length + 1;
  const silent = !!state.rounds.at(-1)?.asks.some((entry) => entry.status === "failed");
  const ready = finding.next === "brief" && answered > 0;
  const write = (): void => {
    if (!state.brief) caseFile.writeBrief(strongestObjection(caseFile));
    onRead();
  };
  const advice = finding.settled ? "Settled. More questions would add little." : `No cause has passed ${DECISION.confident * 100}%. You can say so in the brief or keep asking.`;
  return (
    <section className="tray" aria-label={`Round ${number}`} data-busy={busy}>
      <ul>{PARTNERS.map((id) => <Ticket key={id} desk={desk} partner={id} />)}</ul>
      <div className="tray-side">
        <p>{busy ? "Letters are on their way" : silent ? "Some sites did not reply. Ask them again." : ready ? advice : `Round ${number}. The bar shows how much each question should settle.`}</p>
        {answered > 0 && <button type="button" className={`pill ${ready ? "red" : "quiet small"}`} disabled={busy} onClick={write}><FileTextIcon size={18} weight="bold" /> {state.brief ? "Read the brief" : "Write the brief"}</button>}
        <button type="button" className={`pill ${ready ? "quiet small" : ""}`} disabled={busy || !chosen} onClick={() => void ask()}><PaperPlaneTiltIcon size={18} weight="bold" /> {busy ? "Asking" : !chosen ? "Pick a question" : `Ask ${chosen === 1 ? "this one" : `these ${chosen}`}`}</button>
      </div>
    </section>
  );
};
