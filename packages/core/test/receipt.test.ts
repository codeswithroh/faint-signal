import { describe, expect, it } from "vitest";
import { createKeyPair, signReceipt, verifyReceipt } from "../src/index.ts";

const unsigned = { version: 2, partner: "pharmacy", question: "pharmacy.remedies.north", caseRef: "drill-1", weekEnding: "2026-03-08", level: 2 } as const;

describe("receipts", () => {
  it("accepts a genuine receipt and nothing else", async () => {
    const [own, other] = await Promise.all([createKeyPair(), createKeyPair()]);
    const receipt = await signReceipt(unsigned, own.privateKey);
    expect(await verifyReceipt(receipt, own.publicKey)).toBe(true);
    expect(await verifyReceipt(receipt, other.publicKey)).toBe(false);
    for (const change of [{ level: 3 }, { level: null }, { caseRef: "drill-2" }, { weekEnding: "2026-03-15" }, { question: "pharmacy.remedies.south" }, { partner: "clinic" }, { signature: "bm9wZQ==" }]) {
      expect(await verifyReceipt({ ...receipt, ...change } as typeof receipt, own.publicKey), JSON.stringify(change)).toBe(false);
    }
  });
});
