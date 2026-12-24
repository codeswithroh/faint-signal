import { describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import { Dial } from "@faint-signal/look/dial";
import { ArrowClockwiseIcon, PaperPlaneTiltIcon, SealCheckIcon, WarningIcon } from "@phosphor-icons/react";
import type { PartnerFile } from "../src/partner.ts";
import type { DeskAnswers } from "./use-desk-answers.ts";

export const QuestionBoard = ({ desk, partner }: { desk: DeskAnswers; partner: PartnerFile }) => {
  const open = partner.questions.filter((id) => !(id in desk.answers));
  return (
    <section className="board">
      <header><h2>Ask it yourself.</h2>{open.length > 1 && <button type="button" className="pill quiet small" onClick={() => open.forEach((id) => void desk.ask(id))}><PaperPlaneTiltIcon size={17} weight="bold" /> Ask all {open.length}</button>}</header>
      <ul>
        {partner.questions.map((id) => {
          const found = desk.answers[id];
          const busy = desk.waiting.has(id);
          return (
            <li key={id} data-level={found ? (found.receipt.level ?? "none") : undefined} data-busy={busy}>
              <p>{describeQuestion(id).ask}</p>
              <Dial answer={found?.receipt.level ?? null} size={150} plain />
              <div aria-live="polite">
                {found ? <><strong>{levelText(found.receipt.level)}</strong><span>{meaningOf(found.receipt.level)}</span></> : <button type="button" className="pill small" disabled={busy} onClick={() => void desk.ask(id)}>{busy ? <ArrowClockwiseIcon size={16} className="spin" /> : <PaperPlaneTiltIcon size={16} weight="bold" />} {busy ? "Reading" : "Ask"}</button>}
              </div>
              {found && <span className="seal" data-hint={found.genuine ? "Your browser checked the signature" : "The signature does not match this desk"}>{found.genuine ? <SealCheckIcon size={26} weight="fill" /> : <WarningIcon size={26} weight="fill" />}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
