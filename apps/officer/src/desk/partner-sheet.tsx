import type { PartnerId } from "@faint-signal/core";
import { questionsFor } from "@faint-signal/core";
import { ArrowSquareOutIcon, XIcon } from "@phosphor-icons/react";
import { PARTNER } from "../investigation/partners.ts";
import { QuestionRow } from "./question-row.tsx";
import type { Desk } from "./use-desk.ts";

export const PartnerSheet = ({ desk, partner }: { desk: Desk; partner: PartnerId }) => {
  const { name, kind, owns, origin } = PARTNER[partner];
  return (
    <section className="panel partner-sheet" key={partner} aria-label={name}>
      <header>
        <div><h2>{name}</h2><p>{kind}, simulated. Holds {owns}.</p></div>
        <a className="round" href={origin} target="_blank" rel="noreferrer" aria-label={`Visit ${name}`} data-hint="Visit its own site" data-hint-side="below"><ArrowSquareOutIcon size={18} weight="bold" /></a>
        <button type="button" className="round" aria-label="Back to the town" onClick={() => desk.setFocus(null)}><XIcon size={18} weight="bold" /></button>
      </header>
      <ul>{questionsFor(partner).map((question) => <QuestionRow key={question.id} question={question} desk={desk} />)}</ul>
    </section>
  );
};
