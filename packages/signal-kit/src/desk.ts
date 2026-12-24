import { signReceipt } from "@faint-signal/core";
import type { Receipt } from "@faint-signal/core";
import type { Row } from "./rows.ts";
import { answerFromRows, weekEndingOf } from "./rows.ts";
import type { PartnerFile } from "./partner.ts";

export interface DeskOptions {
  partner: Pick<PartnerFile, "partner" | "questions">;
  privateKey: JsonWebKey;
  loadRows(caseRef: string): Promise<Row[]>;
}

export type DeskReply = { status: number; body: { ok: true; receipt: Receipt } | { ok: false; reason: string } };

const CASE_REF = /^[a-z0-9-]{1,40}$/;
const refuse = (status: number, reason: string): DeskReply => ({ status, body: { ok: false, reason } });

export const answerRequest = async (body: unknown, options: DeskOptions): Promise<DeskReply> => {
  const { question, caseRef } = (body ?? {}) as Record<string, unknown>;
  const { partner, questions } = options.partner;
  if (typeof question !== "string" || !questions.includes(question)) {
    return refuse(400, "This desk answers only the questions on its list.");
  }
  if (typeof caseRef !== "string" || !CASE_REF.test(caseRef)) return refuse(400, "The request has no valid case reference.");
  const rows = await options.loadRows(caseRef);
  const receipt = { version: 2, partner, question, caseRef, weekEnding: weekEndingOf(rows), level: answerFromRows(rows, question) } as const;
  return { status: 200, body: { ok: true, receipt: await signReceipt(receipt, options.privateKey) } };
};
