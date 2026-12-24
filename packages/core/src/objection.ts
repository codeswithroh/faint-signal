import { CAUSE_TEXT } from "./causes.ts";
import { levelText, meaningOf } from "./meaning.ts";
import type { Dissent, Flip } from "./reasoning.ts";
import { describeQuestion } from "./reasoning.ts";

export interface Doubts {
  dissent: Dissent[];
  flips: Flip[];
}

export const objectionFrom = ({ dissent, flips }: Doubts): string => {
  const [worst] = dissent;
  if (worst) return `${describeQuestion(worst.questionId).short} came back ${meaningOf(worst.answer)}. That would be rare if this were the cause.`;
  const [flip] = flips;
  if (flip) {
    return `If ${describeQuestion(flip.questionId).short.toLowerCase()} had been ${levelText(flip.to).toLowerCase()}, ${CAUSE_TEXT[flip.newCause].name.toLowerCase()} would lead instead.`;
  }
  return "No single answer would overturn this. The weak point is that every answer covers one week only.";
};
