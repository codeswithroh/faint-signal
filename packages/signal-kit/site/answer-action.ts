import type { Receipt } from "@faint-signal/core";
import { levelText, meaningOf } from "@faint-signal/core";
import type { PartnerFile } from "../src/partner.ts";
import { readingKey } from "../src/partner.ts";

export type Reply = { ok: true; receipt: Receipt } | { ok: false; reason: string };

interface CallContext {
  slyData?: Record<string, unknown>;
}

const siteRoot = (path: string): string => {
  const here = new URL("./", import.meta.url);
  const root = here.pathname.endsWith("/bridge/") ? new URL("../", here) : here;
  return new URL(path, root).href;
};

export const loadPartner = async (): Promise<PartnerFile> => (await fetch(siteRoot("partner.json"))).json();

export const askDesk = async (question: string, caseRef: string): Promise<Reply> => {
  try {
    const response = await fetch(siteRoot("api/answer"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, caseRef }),
    });
    return await response.json();
  } catch {
    return { ok: false, reason: "The desk did not reply. Try again in a moment." };
  }
};

export const answerAction = (partner: PartnerFile, share: object = {}): object => ({
  name: "answer_question",
  description: "Answer one question from this desk's fixed list with a level from 0 to 3, compared with the last eight weeks. Returns the level and what it means. Counts and records are never returned.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["question"],
    properties: { question: { type: "string", enum: partner.questions, description: "The id of the question, exactly as listed." } },
  },
  slyData: { reads: ["case_ref"], writes: [readingKey(partner.partner)] },
  execute: async ({ question }: { question: string }, context?: CallContext) => {
    const caseRef = context?.slyData?.case_ref;
    const reply = await askDesk(question, typeof caseRef === "string" ? caseRef : partner.caseRef);
    if (!reply.ok) return reply;
    const { receipt } = reply;
    window.dispatchEvent(new CustomEvent("desk-answer", { detail: receipt }));
    return {
      ok: true,
      question,
      level: levelText(receipt.level),
      meaning: meaningOf(receipt.level),
      sly_data: { [readingKey(partner.partner)]: receipt },
    };
  },
  ...share,
});
