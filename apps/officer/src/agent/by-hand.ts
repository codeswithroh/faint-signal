import type { PartnerId, Receipt } from "@faint-signal/core";
import type { CaseActions } from "../investigation/case-actions.ts";
import type { CaseFile, Finding, Round } from "../investigation/case-file.ts";

export interface Courier {
  deliver(partner: PartnerId, way: "out" | "back"): Promise<void>;
}

export const collectAnswers = async (file: CaseFile, round: Round, courier: Courier): Promise<(Receipt | null)[]> => {
  const { drill, panel } = file.snapshot();
  return Promise.all(
    round.asks.map(async ({ partner, questionId }) => {
      const answer = panel.members[partner]?.ask(questionId, drill.id) ?? Promise.reject(new Error("Nobody to ask."));
      file.mark(partner, "asking");
      const [receipt] = await Promise.all([answer.catch(() => null), courier.deliver(partner, "out")]);
      if (receipt) await courier.deliver(partner, "back");
      if (file.isOpen(drill)) file.mark(partner, receipt ? "sealed" : "failed");
      return receipt;
    }),
  );
};

export const askRoundByHand = async (file: CaseFile, actions: CaseActions, questionIds: readonly string[], courier: Courier): Promise<Finding> => {
  const { drill } = file.snapshot();
  const receipts = await collectAnswers(file, file.plan(questionIds), courier);
  return file.isOpen(drill) ? (await actions.openReceipts(receipts)).finding : file.finding();
};
