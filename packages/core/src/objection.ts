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
    return `One answer could overturn it: ${describeQuestion(flip.questionId).short.toLowerCase()}. At ${levelText(flip.to).toLowerCase()} instead of ${levelText(flip.from).toLowerCase()}, ${CAUSE_TEXT[flip.newCause].name.toLowerCase()} would lead.`;
  }
  return "No single answer would overturn this. The weak point is that every answer covers one week only.";
};
