import type { Cause } from "./causes.ts";
import { CAUSES, CAUSE_TEXT } from "./causes.ts";
import { objectionFrom } from "./objection.ts";
import type { PartnerId } from "./questions.ts";
import type { Answers, Reasoner } from "./reasoning.ts";
import { DECISION } from "./reasoning.ts";

const percent = (value: number): number => Math.round(value * 100);
const share = (cause: Cause, probability: number) => ({ leading: CAUSE_TEXT[cause].name, percent: percent(probability) });

export interface NextQuestion {
  organisation: PartnerId;
  question: string;
  ask: string;
  bits: number;
}

export const nextQuestions = (reasoner: Reasoner, answers: Answers): NextQuestion[] =>
  reasoner.nextRound(answers).map(({ question, bits }) => ({ organisation: question.partner, question: question.id, ask: question.ask, bits: Number(bits.toFixed(3)) }));

export const findingFrom = (reasoner: Reasoner, answers: Answers) => {
  const belief = reasoner.belief(answers);
  const { cause, probability } = reasoner.leading(answers);
  const settled = probability >= DECISION.confident;
  return {
    ...share(cause, probability),
    zone: reasoner.zone(answers),
    settled,
    next: settled || !reasoner.nextRound(answers).length ? ("brief" as const) : ("ask again" as const),
    causes: CAUSES.map((id) => ({ cause: CAUSE_TEXT[id].name, percent: percent(belief[id]) })),
    objection: objectionFrom({ dissent: reasoner.dissent(answers), flips: reasoner.flips(answers) }),
    without: reasoner.withoutEach(answers).map(({ partner, cause: left, probability: chance, holds }) => ({ organisation: partner, ...share(left, chance), holds })),
    checkFirst: reasoner.suspect(answers)?.partner ?? null,
    sample: CAUSE_TEXT[cause].sample,
  };
};
