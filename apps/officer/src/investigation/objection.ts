import { CAUSE_TEXT, describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import type { CaseFile } from "./case-file.ts";

export const strongestObjection = (file: CaseFile): string => {
  const { dissent, flips } = file.doubts();
  const [worst] = dissent;
  if (worst) return `${describeQuestion(worst.questionId).short} came back ${meaningOf(worst.answer)}. That would be rare if this were the cause.`;
  const [flip] = flips;
  if (flip) {
    return `If ${describeQuestion(flip.questionId).short.toLowerCase()} had been ${levelText(flip.to).toLowerCase()}, ${CAUSE_TEXT[flip.newCause].name.toLowerCase()} would lead instead.`;
  }
  return "No single answer would overturn this. The weak point is that every answer covers one week only.";
};
