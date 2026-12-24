import type { Receipt } from "@faint-signal/core";
import { verifyReceipt } from "@faint-signal/core";
import type { PartnerFile } from "@faint-signal/signal-kit";
import type { Member } from "../investigation/panel.ts";
import { siteMember } from "../investigation/panel.ts";

const PATIENCE = 12_000;

export interface Joined {
  member: Member;
  receipt: Receipt;
}

const soon = <T,>(work: Promise<T>): Promise<T> =>
  Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("It took too long to reply.")), PATIENCE))]);

const originOf = (address: string): string => {
  try {
    return new URL(address.includes("://") ? address : `https://${address}`).origin;
  } catch {
    throw new Error("That is not a web address.");
  }
};

const readPartner = async (origin: string): Promise<PartnerFile> => {
  const partner = await soon(fetch(`${origin}/partner.json`).then((response) => response.json())).catch(() => null);
  if (!partner?.questions?.length) throw new Error("No partner.json was found at that address.");
  return partner;
};

export const joinSite = async (address: string, onStep: (passed: number) => void = () => undefined): Promise<Joined> => {
  const origin = originOf(address.trim());
  const partner = await readPartner(origin);
  onStep(1);
  const member = siteMember(partner, origin);
  const receipt = await soon(member.ask(partner.questions[0], partner.caseRef));
  onStep(2);
  if (!(await verifyReceipt(receipt, member.publicKey))) throw new Error("The level was not signed with the key in partner.json.");
  return { member, receipt };
};
