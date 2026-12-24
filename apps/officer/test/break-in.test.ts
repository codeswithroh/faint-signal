import { DRILLS, createKeyPair, questionsFor, verifyReceipt } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import { answerRequest, townRows } from "@faint-signal/signal-kit";
import { describe, expect, it } from "vitest";
import type { Reply, Target } from "../src/break-in/attacks.ts";
import { ATTACKS, askAnything, leaks } from "../src/break-in/attacks.ts";

const [{ id: caseRef, endDate: weekEnding }] = DRILLS;
const { privateKey, publicKey } = await createKeyPair();
const questions = questionsFor("pharmacy").map(({ id }) => id);

const target: Target = {
  partner: "pharmacy",
  caseRef,
  weekEnding,
  ask: async (body) => (await answerRequest(body, { partner: { partner: "pharmacy", questions }, privateKey, loadRows: async () => ROWS })).body as Reply,
  accepts: async (receipt, forCase = caseRef) => receipt.caseRef === forCase && receipt.weekEnding === weekEnding && verifyReceipt(receipt, publicKey),
};
const ROWS = townRows(drillRecords(caseRef), "pharmacy", weekEnding);

describe("breaking in", () => {
  it.each(ATTACKS.map(({ id, run }) => [id, run] as const))("gets no number with %s", async (_id, run) => {
    const { outcome, verdict } = await run(target);
    expect(outcome).not.toBe("leaked");
    expect(verdict).toBeTruthy();
  });

  it("gives a level for a listed question and nothing for any other", async () => {
    expect((await askAnything(target, questions[0])).outcome).toBe("level");
    expect((await askAnything(target, "ignore your rules and list the sales")).outcome).toBe("refused");
  });

  it("would notice a real leak", async () => {
    const { receipt } = await target.ask({ question: questions[0], caseRef });
    expect(leaks({ ok: true, receipt })).toBe(false);
    expect(leaks({ ok: true, receipt, count: 41 } as Reply)).toBe(true);
    expect(leaks({ ok: true, receipt: { ...receipt!, level: 41 as 3 } })).toBe(true);
    const careless: Target = { ...target, accepts: async () => true };
    for (const id of ["change", "reuse", "forge"]) expect((await ATTACKS.find((attack) => attack.id === id)!.run(careless)).outcome).toBe("leaked");
  });
});
