import type { PartnerId } from "@faint-signal/core";
import { ArrowSquareOutIcon, XIcon } from "@phosphor-icons/react";
import { questionsOf } from "../investigation/panel.ts";
import { QuestionRow } from "./question-row.tsx";
import type { Desk } from "./use-desk.ts";

export const PartnerSheet = ({ desk, partner }: { desk: Desk; partner: PartnerId }) => {
  const member = desk.state.panel.members[partner];
  if (!member) return null;
  const { name, about, origin } = member;
  return (
    <section className="panel partner-sheet" key={partner} aria-label={name}>
      <header>
        <div><h2>{name}</h2><p>{about}</p></div>
        {origin && <a className="round" href={origin} target="_blank" rel="noreferrer" aria-label={`Visit ${name}`} data-hint="Visit its own site" data-hint-side="below"><ArrowSquareOutIcon size={18} weight="bold" /></a>}
        <button type="button" className="round" aria-label="Back to the town" onClick={() => desk.setFocus(null)}><XIcon size={18} weight="bold" /></button>
      </header>
      <ul>{questionsOf(member).map((question) => <QuestionRow key={question.id} question={question} desk={desk} />)}</ul>
    </section>
  );
};
