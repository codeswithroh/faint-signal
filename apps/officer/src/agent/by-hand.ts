import type { PartnerId, Receipt } from "@faint-signal/core";
import type { CaseActions } from "../investigation/case-actions.ts";
import type { CaseFile, Finding } from "../investigation/case-file.ts";
import { PARTNER } from "../investigation/partners.ts";
import { openBridge } from "./runtime.ts";

interface DeskResult {
  ok: boolean;
  reason?: string;
  sly_data?: Record<string, Receipt>;
}

export const askByHand = async (partner: PartnerId, question: string, caseRef: string): Promise<Receipt> => {
  const { origin, name } = PARTNER[partner];
  const bridge = await openBridge(origin, name);
  try {
    const result = (await bridge.request("execute", {
      name: "answer_question",
      args: { question },
      requestId: crypto.randomUUID(),
      slyData: { case_ref: caseRef },
    })) as DeskResult;
    const receipt = result.sly_data?.[`reading_${partner}`];
    if (!result.ok || !receipt) throw new Error(result.reason ?? `${name} did not answer.`);
    return receipt;
  } finally {
    bridge.dispose();
  }
};

export interface Courier {
  deliver(partner: PartnerId, way: "out" | "back"): Promise<void>;
}

export const askRoundByHand = async (file: CaseFile, actions: CaseActions, questionIds: readonly string[], courier: Courier): Promise<Finding> => {
  const { id: caseRef } = file.snapshot().drill;
  const round = file.plan(questionIds);
  const receipts = await Promise.all(
    round.asks.map(async ({ partner, questionId }) => {
      file.mark(partner, "asking");
      const [receipt] = await Promise.all([askByHand(partner, questionId, caseRef).catch(() => null), courier.deliver(partner, "out")]);
      if (receipt) await courier.deliver(partner, "back");
      if (file.snapshot().drill.id === caseRef) file.mark(partner, receipt ? "sealed" : "failed");
      return receipt;
    }),
  );
  if (file.snapshot().drill.id !== caseRef) return file.finding();
  return (await actions.openReceipts(receipts)).finding;
};
