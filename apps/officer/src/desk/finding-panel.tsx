import { BITS_PER_ANSWER, CAUSES, CAUSE_TEXT, DEFAULT_PRIOR, DECISION, describeQuestion, levelText } from "@faint-signal/core";
import type { Cause, Prior } from "@faint-signal/core";
import { CaretDownIcon, MapPinIcon, SealCheckIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { caseFile } from "../session.ts";
import { BeliefBars } from "../ui/belief-bars.tsx";
import { OutsideChecks } from "./outside-checks.tsx";
import type { Desk } from "./use-desk.ts";

const headline = ({ finding, answered }: Desk): string => {
  if (!answered) return "Nothing asked yet";
  const name = CAUSE_TEXT[finding.cause].name;
  return finding.settled ? `${name}. Worth checking.` : `Leaning to ${name.toLowerCase()}`;
};

const PriorSliders = ({ prior }: { prior: Prior }) => {
  const change = (cause: Cause, value: number): void => {
    const others = CAUSES.filter((other) => other !== cause);
    const rest = others.reduce((sum, other) => sum + prior[other], 0);
    caseFile.setPrior(Object.fromEntries([[cause, value], ...others.map((other) => [other, (prior[other] / rest) * (1 - value)])]) as Prior);
  };
  return (
    <div className="priors">
      <p>How common is each cause before anyone answers? Set this for your own town.</p>
      {CAUSES.map((cause) => (
        <label key={cause}><span>{CAUSE_TEXT[cause].name} <b>{Math.round(prior[cause] * 100)}%</b></span>
          <input type="range" min={0.02} max={0.9} step={0.01} value={prior[cause]} onChange={(event) => change(cause, Number(event.target.value))} />
        </label>
      ))}
      <button type="button" className="text-button" onClick={() => caseFile.setPrior(DEFAULT_PRIOR)}>Back to the tested setting</button>
    </div>
  );
};

export const FindingPanel = ({ desk }: { desk: Desk }) => {
  const [tuning, setTuning] = useState(false);
  const [listing, setListing] = useState(false);
  const { state, finding, ghost, viewed, setViewed, answered } = desk;
  const weighed = state.rounds.filter((round) => round.after).length;
  const shown = viewed ?? weighed;
  const receipts = Object.values(state.opened);
  return (
    <section className="panel finding" aria-label="What fits" data-answers={answered}>
      <header>
        <h2 key={headline(desk)}>{headline(desk)}</h2>
        <button type="button" className="round" aria-label="Set starting odds" aria-pressed={tuning} data-hint="Set starting odds" data-hint-side="below-left" onClick={() => setTuning(!tuning)}><SlidersHorizontalIcon size={18} weight="bold" /></button>
      </header>
      {tuning && <PriorSliders prior={state.prior} />}
      <BeliefBars belief={finding.belief} ghost={ghost} />
      <p className="line-key" data-ghost={!!ghost}><i /> {ghost ? "The green marker shows what that answer would do" : `Past ${DECISION.confident * 100}%, the case is settled`}</p>
      {finding.zone && answered > 0 && <p className="zone"><MapPinIcon size={18} weight="fill" /> Points to the {finding.zone} zone</p>}
      {weighed > 0 && (
        <div className="steps" role="group" aria-label="Look back at earlier rounds">
          {Array.from({ length: weighed + 1 }, (_, i) => (
            <button key={i} type="button" aria-pressed={i === shown} data-hint={i ? `After round ${i}` : "Before anyone answered"} onClick={() => setViewed(i === weighed ? null : i)}>{i || "Start"}</button>
          ))}
        </div>
      )}
      <button type="button" className="ledger-toggle" aria-expanded={listing} disabled={!answered} onClick={() => setListing(!listing)}>
        <SealCheckIcon size={20} weight="fill" />
        <span>{answered ? <><b>{answered} {answered === 1 ? "level" : "levels"}</b> left the buildings. {(answered * BITS_PER_ANSWER).toFixed(0)} bits at most.</> : "Nothing has left the buildings"}</span>
        <CaretDownIcon size={15} weight="bold" />
      </button>
      {listing && (
        <ul className="ledger">
          {receipts.map(({ receipt, round }) => (
            <li key={receipt.question}><span>{describeQuestion(receipt.question).short}</span><b>{levelText(receipt.level)}</b><code data-hint="The first letters of the signature the desk checked">{receipt.signature.slice(0, 10)}</code><i>round {round}</i></li>
          ))}
        </ul>
      )}
      {answered > 0 && <OutsideChecks desk={desk} />}
    </section>
  );
};
