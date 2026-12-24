import type { PartnerId, Question, Receipt } from "@faint-signal/core";
import { PARTNERS, createKeyPair, describeQuestion, questionsFor, verifyReceipt } from "@faint-signal/core";
import type { PartnerFile, Row } from "@faint-signal/signal-kit";
import { answerRequest, answerable, readingKey } from "@faint-signal/signal-kit";
import publicKeys from "../../../../town/public-keys.json";
import { askSite } from "../agent/ask-site.ts";
import { PARTNER, TOWN_NAME } from "./partners.ts";

export interface Member {
  id: PartnerId;
  name: string;
  about: string;
  origin: string | null;
  questions: readonly string[];
  publicKey: JsonWebKey;
  ask(question: string, caseRef: string): Promise<Receipt>;
}

export interface Panel {
  place: string;
  simulated: boolean;
  own: boolean;
  members: Partial<Record<PartnerId, Member>>;
}

const receiptOrReason = (reply: { ok: boolean; reason?: string }, receipt: Receipt | undefined, name: string): Receipt => {
  if (!reply.ok || !receipt) throw new Error(reply.reason ?? `${name} did not answer.`);
  return receipt;
};

type SiteFacts = Pick<PartnerFile, "partner" | "name" | "kind" | "owns" | "questions" | "publicKey" | "simulated">;

export const siteMember = (site: SiteFacts, origin: string): Member => ({
  id: site.partner,
  name: site.name,
  about: `${site.kind}${site.simulated ? ", simulated" : ""}. Holds ${site.owns}.`,
  origin,
  questions: site.questions,
  publicKey: site.publicKey,
  ask: async (question, caseRef) => {
    const reply = await askSite(origin, site.name, question, caseRef);
    return receiptOrReason(reply, reply.sly_data?.[readingKey(site.partner)], site.name);
  },
});

export const recordsMember = async (id: PartnerId, name: string, about: string, rows: readonly Row[]): Promise<Member> => {
  const { privateKey, publicKey } = await createKeyPair();
  const questions = answerable(rows, questionsFor(id).map((question) => question.id));
  return {
    id,
    name,
    about,
    origin: null,
    questions,
    publicKey,
    ask: async (question, caseRef) => {
      const { body } = await answerRequest({ question, caseRef }, { partner: { partner: id, questions }, privateKey, loadRows: async () => [...rows] });
      return receiptOrReason(body, body.ok ? body.receipt : undefined, name);
    },
  };
};

export const TARROW: Panel = {
  place: `${TOWN_NAME}, simulated`,
  simulated: true,
  own: false,
  members: Object.fromEntries(
    PARTNERS.map((id) => [id, siteMember({ ...PARTNER[id], partner: id, simulated: true, questions: questionsFor(id).map((question) => question.id), publicKey: publicKeys[id] }, PARTNER[id].origin)]),
  ),
};

export const membersOf = ({ members }: Panel): Member[] => PARTNERS.flatMap((id) => members[id] ?? []);

export const questionsOf = (member: Member | undefined): Question[] => member?.questions.map(describeQuestion) ?? [];

export const nameIn = ({ members }: Panel, id: PartnerId): string => members[id]?.name ?? PARTNER[id].kind;

export const isGenuine = async ({ members }: Panel, receipt: Receipt, caseRef: string, weekEnding: string): Promise<boolean> => {
  const member = members[receipt.partner];
  return !!member && receipt.caseRef === caseRef && receipt.weekEnding === weekEnding && verifyReceipt(receipt, member.publicKey);
};
