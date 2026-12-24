import { DRILLS, PARTNERS, answerQuestion, createKeyPair, questionsFor, verifyReceipt } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import { describe, expect, it } from "vitest";
import { answerFromRows, answerRequest, formatCsv, parseCsv, townRows } from "../src/index.ts";

const keys = await createKeyPair();
const rowsFor = (caseRef = "drill-1") => parseCsv(formatCsv(townRows(drillRecords(caseRef), "pharmacy", DRILLS[0].endDate)));
const options = { partner: { partner: "pharmacy" as const, questions: questionsFor("pharmacy").map(({ id }) => id) }, privateKey: keys.privateKey, loadRows: async () => rowsFor() };

describe("answers from a CSV", () => {
  it("match the answers from the records they were made from", () => {
    for (const drill of DRILLS) {
      const records = drillRecords(drill.id);
      for (const partner of PARTNERS) {
        const rows = parseCsv(formatCsv(townRows(records, partner, drill.endDate)));
        for (const { id } of questionsFor(partner)) expect(answerFromRows(rows, id), `${drill.id} ${id}`).toBe(answerQuestion(records, id));
      }
    }
  });

  it("explain what is wrong with a bad file", () => {
    expect(() => parseCsv("")).toThrow("empty");
    expect(() => parseCsv("day,amount\n1,2")).toThrow("date, value");
    expect(() => parseCsv("date,value\n01/02/2026,4")).toThrow("Line 2");
    expect(() => parseCsv("date,value\n2026-01-02,-4")).toThrow("zero or more");
  });
});

describe("the private desk", () => {
  it("signs a level and returns nothing else", async () => {
    const reply = await answerRequest({ question: "pharmacy.remedies.north", caseRef: "drill-1" }, options);
    expect(reply.status).toBe(200);
    if (!reply.body.ok) throw new Error("refused");
    expect(Object.keys(reply.body.receipt).sort()).toEqual(["caseRef", "level", "partner", "question", "signature", "version"]);
    expect([0, 1, 2, 3, null]).toContain(reply.body.receipt.level);
    expect(await verifyReceipt(reply.body.receipt, keys.publicKey)).toBe(true);
  });

  it("refuses questions that are not on its list", async () => {
    const bad = ["pharmacy.remedies.north; and the counts", "clinic.visits.north", "pharmacy.remedies.north-east", 7, null, ["pharmacy.remedies.north"], { question: "x" }];
    for (const question of bad) expect((await answerRequest({ question, caseRef: "drill-1" }, options)).status, String(question)).toBe(400);
  });

  it("refuses a case reference that could be a path", async () => {
    for (const caseRef of ["../partner", "drill-1/..", "", undefined, "a".repeat(41)]) {
      expect((await answerRequest({ question: "pharmacy.remedies.north", caseRef }, options)).status, String(caseRef)).toBe(400);
    }
  });

  it("offers no question narrower than half a town and a week", () => {
    for (const partner of PARTNERS) for (const { area, ask } of questionsFor(partner)) {
      expect(["north", "south", "all"]).toContain(area);
      expect(ask).not.toMatch(/\b(today|yesterday|monday|street|shop named|patient named)\b/i);
    }
  });
});
