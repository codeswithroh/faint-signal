import type { Question } from "@faint-signal/core";
import { QUESTIONS } from "@faint-signal/core";
import type { Round } from "../investigation/case-file.ts";
import { partnerAt } from "../investigation/partners.ts";
import type { ConsentInfo } from "./runtime.ts";

const PLAIN = /^(please\s+)?(answer\s+)?(the\s+)?(question\s*)?:?\s*$/i;

export const listedQuestion = ({ peerOrigin, requestText = "" }: ConsentInfo): Question | null => {
  const partner = partnerAt(peerOrigin);
  const named = QUESTIONS.filter((question) => requestText.includes(question.id));
  if (named.length !== 1 || named[0].partner !== partner?.id) return null;
  const rest = requestText.replaceAll(named[0].id, "").replace(/["'“”.\s]+/g, " ").trim();
  return PLAIN.test(rest) ? named[0] : null;
};

export const isPlannedRequest = (info: ConsentInfo, round: Round | undefined): boolean => {
  const question = listedQuestion(info);
  return !!question && !!round?.asks.some((ask) => ask.questionId === question.id);
};
