import { DRILLS } from "@faint-signal/core";
import type { PartnerId } from "@faint-signal/core";
import { TARROW, isGenuine } from "../investigation/panel.ts";
import { PARTNER } from "../investigation/partners.ts";
import type { Reply, Target } from "./attacks.ts";

const [{ id: CASE, endDate }] = DRILLS;

export const answerAddress = (partner: PartnerId): string => `${PARTNER[partner].origin}/api/answer`;

export const liveTarget = (partner: PartnerId): Target => ({
  partner,
  caseRef: CASE,
  weekEnding: endDate,
  ask: async (body) => (await fetch(answerAddress(partner), { method: "POST", body: JSON.stringify(body) })).json() as Promise<Reply>,
  accepts: (receipt, caseRef = CASE) => isGenuine(TARROW, receipt, caseRef, endDate),
});
