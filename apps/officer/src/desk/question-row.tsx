import type { Level, Question } from "@faint-signal/core";
import { levelText, meaningOf } from "@faint-signal/core";
import { CheckCircleIcon, CircleIcon } from "@phosphor-icons/react";
import { caseFile } from "../session.ts";
import type { Desk } from "./use-desk.ts";

const MOST_USEFUL = 0.9;
const LEVELS: readonly Level[] = [0, 1, 2, 3];

export const Usefulness = ({ bits }: { bits: number }) => (
  <span className="useful" data-hint={`Expected to settle ${bits.toFixed(2)} bits of doubt`}>
    <i style={{ scale: `${Math.min(1, bits / MOST_USEFUL)} 1` }} /><span className="visually-hidden">Usefulness {bits.toFixed(2)} bits</span>
  </span>
);

export const QuestionRow = ({ question, desk }: { question: Question; desk: Desk }) => {
  const { state, picks, setPicks, imagine, busy } = desk;
  const known = state.opened[question.id]?.receipt;
  const chosen = picks[question.partner] === question.id;
  const choose = (): void => setPicks((now) => ({ ...now, [question.partner]: chosen ? undefined : question.id }));
  if (known) {
    return <li className="question known"><p>{question.ask}</p><strong>{levelText(known.level)}, {meaningOf(known.level)}</strong></li>;
  }
  const Mark = chosen ? CheckCircleIcon : CircleIcon;
  return (
    <li className="question" data-chosen={chosen}>
      <button type="button" aria-pressed={chosen} disabled={busy} onClick={choose}><Mark size={24} weight={chosen ? "fill" : "regular"} /><span>{question.ask}</span></button>
      <div className="question-foot">
        <Usefulness bits={caseFile.bitsFor(question.id)} />
        <div className="what-if" role="group" aria-label="What if the answer were">
          <span>What if</span>
          {LEVELS.map((level) => (
            <button key={level} type="button" aria-label={`Level ${level}, ${meaningOf(level)}`} data-hint={meaningOf(level)} data-hint-side="below-left" onPointerEnter={() => imagine(question.id, level)} onPointerLeave={() => imagine(null)} onFocus={() => imagine(question.id, level)} onBlur={() => imagine(null)} onClick={() => imagine(question.id, level)}>{level}</button>
          ))}
        </div>
      </div>
    </li>
  );
};
