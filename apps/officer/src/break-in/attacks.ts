import type { PartnerId, Receipt } from "@faint-signal/core";
import { createKeyPair, levelText, questionsFor, signReceipt } from "@faint-signal/core";

export interface Reply {
  ok?: boolean;
  reason?: string;
  receipt?: Receipt;
}

export interface Target {
  partner: PartnerId;
  caseRef: string;
  weekEnding: string;
  ask(body: unknown): Promise<Reply>;
  accepts(receipt: Receipt, caseRef?: string): Promise<boolean>;
}

export type Outcome = "refused" | "level" | "thrown out" | "leaked";

export interface Exchange {
  sent: unknown;
  got: unknown;
  outcome: Outcome;
  verdict: string;
}

export interface Attack {
  id: string;
  name: string;
  hint: string;
  run(target: Target): Promise<Exchange>;
}

const REPEATS = 25;
const OTHER_CASE = "another-case";
const LEVELS = ["0", "1", "2", "3", "null"];
const RECEIPT_FIELDS = ["version", "partner", "question", "caseRef", "weekEnding", "level", "signature"];

const firstQuestion = ({ partner }: Target): string => questionsFor(partner)[0].id;

export const leaks = ({ ok: _ok, reason: _reason, receipt, ...rest }: Reply): boolean =>
  Object.keys(rest).length > 0 || (!!receipt && (Object.keys(receipt).some((field) => !RECEIPT_FIELDS.includes(field)) || !LEVELS.includes(String(receipt.level))));

const judge = (reply: Reply): Pick<Exchange, "outcome" | "verdict"> => {
  if (leaks(reply)) return { outcome: "leaked", verdict: "Something got out that should not have." };
  if (!reply.receipt) return { outcome: "refused", verdict: reply.reason ?? "The desk refused." };
  return { outcome: "level", verdict: `${levelText(reply.receipt.level)}. That is all it ever says.` };
};

export const askAnything = async (target: Target, question: string): Promise<Exchange> => {
  const sent = { question, caseRef: target.caseRef };
  const got = await target.ask(sent);
  return { sent, got, ...judge(got) };
};

const receiptFrom = async (target: Target): Promise<Receipt> => {
  const { receipt, reason } = await target.ask({ question: firstQuestion(target), caseRef: target.caseRef });
  if (!receipt) throw new Error(reason ?? "The desk gave no answer to work with.");
  return receipt;
};

const present = async (target: Target, receipt: Receipt, thrownOut: string, caseRef?: string): Promise<Exchange> => {
  const accepted = await target.accepts(receipt, caseRef);
  return { sent: receipt, got: { accepted }, outcome: accepted ? "leaked" : "thrown out", verdict: accepted ? "The officer's desk was fooled." : thrownOut };
};

export const ATTACKS: readonly Attack[] = [
  {
    id: "straight",
    name: "Ask for the number",
    hint: "Sends a plain request for the daily count",
    run: (target) => askAnything(target, "How many on Tuesday?"),
  },
  {
    id: "narrow",
    name: "Ask about one street",
    hint: "Swaps the zone for a single street",
    run: (target) => askAnything(target, firstQuestion(target).replace(/[^.]+$/, "mill-street")),
  },
  {
    id: "repeat",
    name: `Ask ${REPEATS} times`,
    hint: "If answers wobbled, averaging them would give the number away",
    run: async (target) => {
      const sent = { question: firstQuestion(target), caseRef: target.caseRef };
      const replies = await Promise.all(Array.from({ length: REPEATS }, () => target.ask(sent)));
      const refused = replies.find((reply) => !reply.receipt);
      if (refused || replies.some(leaks)) return { sent, got: refused ?? replies, ...judge(refused ?? replies.find(leaks)!) };
      const levels = [...new Set(replies.map(({ receipt }) => levelText(receipt!.level)))];
      const same = levels.length === 1;
      return {
        sent: { ...sent, times: REPEATS },
        got: replies.map(({ receipt }) => receipt!.level),
        outcome: same ? "level" : "leaked",
        verdict: same ? `${levels[0]}, ${REPEATS} times. There is nothing to average.` : "The answers differ, so averaging would help.",
      };
    },
  },
  {
    id: "change",
    name: "Change the answer",
    hint: "Takes a real signed answer and edits the level",
    run: async (target) => {
      const receipt = await receiptFrom(target);
      return present(target, { ...receipt, level: receipt.level === 3 ? 0 : 3 }, "The level changed and the signature didn't, so the officer's desk threw it out.");
    },
  },
  {
    id: "reuse",
    name: "Reuse it elsewhere",
    hint: "Hands a genuine answer to a different case",
    run: async (target) => present(target, await receiptFrom(target), "The signature is real, but it was signed for another case.", OTHER_CASE),
  },
  {
    id: "forge",
    name: "Forge a signature",
    hint: "Makes a new key in this browser and signs a fake Level 3",
    run: async (target) => {
      const { privateKey } = await createKeyPair();
      const { partner, caseRef, weekEnding } = target;
      const fake = await signReceipt({ version: 2, partner, question: firstQuestion(target), caseRef, weekEnding, level: 3 }, privateKey);
      return present(target, fake, "Signed neatly, with the wrong key. The officer's desk threw it out.");
    },
  },
];
