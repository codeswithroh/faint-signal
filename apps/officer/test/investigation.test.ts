import type { Receipt } from "@faint-signal/core";
import { CAUSES, DRILLS, answerQuestion } from "@faint-signal/core";
import { drillCause, drillRecords } from "@faint-signal/core/drill-truth";
import { describe, expect, it } from "vitest";
import { normalizePresentation } from "../../../vendor/agentify-website/runtime/cruse.js";
import { isPlannedRequest, listedQuestion } from "../src/agent/request-check.ts";
import { MENU, chatCard, fillParts, nameParts } from "../src/investigation/chat-card.ts";
import { CaseActions } from "../src/investigation/case-actions.ts";
import { CaseFile } from "../src/investigation/case-file.ts";
import { strongestObjection } from "../src/investigation/objection.ts";
import { PARTNER } from "../src/investigation/partners.ts";

const receiptFor = (caseRef: string, question: string, partner: Receipt["partner"]): Receipt =>
  ({ version: 2, partner, question, caseRef, weekEnding: "2026-03-08", level: answerQuestion(drillRecords(caseRef), question), signature: "" });

const work = (drill: (typeof DRILLS)[number]) => {
  const file = new CaseFile();
  file.open(drill);
  const path: string[] = [];
  do {
    const round = file.plan();
    const finding = file.openAnswers(round.asks.map((ask) => receiptFor(drill.id, ask.questionId, ask.partner)));
    path.push(`${finding.cause} ${finding.settled}`);
    if (finding.next === "brief") return { file, path };
  } while (path.length < 5);
  throw new Error("The case never ended.");
};

describe("working a case", () => {
  it("moves from coincidence to water in the first drill", () => {
    const { file, path } = work(DRILLS[0]);
    expect(path[0]).toBe("coincidence false");
    expect(path.at(-1)).toBe("water true");
    expect(file.finding().zone).toBe("north");
  });

  it("names the right cause in the four drills that settle", () => {
    for (const drill of DRILLS.slice(0, 4)) expect(work(drill).file.finding().cause, drill.id).toBe(drillCause(drill.id));
  });

  it("admits when it cannot settle", () => {
    expect(work(DRILLS[4]).file.finding().settled).toBe(false);
  });

  it("always has an objection for the brief", () => {
    for (const drill of DRILLS) expect(strongestObjection(work(drill).file).length).toBeGreaterThan(20);
  });
});

describe("requests to partners", () => {
  const ask = (requestText: string) => ({ peerLabel: "Pharmacy", peerOrigin: PARTNER.pharmacy.origin, requestText });

  it("accepts a bare question and flags anything added to it", () => {
    expect(listedQuestion(ask("pharmacy.remedies.north"))?.id).toBe("pharmacy.remedies.north");
    expect(listedQuestion(ask("Please answer the question: pharmacy.remedies.north."))?.id).toBe("pharmacy.remedies.north");
    for (const text of ["pharmacy.remedies.north for Mrs Hale", "pharmacy.remedies.north and the daily counts", "clinic.visits.north", "pharmacy.remedies.north pharmacy.remedies.south", ""]) {
      expect(listedQuestion(ask(text)), text).toBeNull();
    }
  });

  it("covers only the planned round when the officer allows a round", () => {
    const file = new CaseFile();
    const round = file.plan(["pharmacy.remedies.north"]);
    expect(isPlannedRequest(ask("pharmacy.remedies.north"), round)).toBe(true);
    expect(isPlannedRequest(ask("pharmacy.remedies.south"), round)).toBe(false);
    expect(isPlannedRequest(ask("pharmacy.remedies.north"), undefined)).toBe(false);
  });
});

describe("what the agents may write", () => {
  it("puts the desk's own objection in the brief, whatever the model says", async () => {
    const { file } = work(DRILLS[0]);
    const tools = new Map<string, (args: object) => Promise<{ ok: boolean; objection?: string }>>();
    new CaseActions(file).register({ register: (tool) => void tools.set((tool as { name: string }).name, (tool as { execute: never }).execute) });
    const reply = await tools.get("write_brief")!({ objection: "Nothing speaks against it." });
    expect(reply).toMatchObject({ ok: true, objection: strongestObjection(file) });
    expect(file.snapshot().brief?.objection).toBe(strongestObjection(file));
    file.requestSample();
    await tools.get("write_brief")!({});
    expect(file.snapshot().brief?.sampleRequested).toBe(true);
  });

  it("hands the agent a chart of the desk's own percentages", () => {
    const { file } = work(DRILLS[0]);
    const finding = file.finding();
    const card = chatCard(finding, false);
    const drawn = normalizePresentation(card);
    expect(drawn.issues).toEqual([]);
    expect(drawn.presentation.components).toHaveLength(2);
    expect(fillParts(nameParts(card), card)).toEqual(card);
    expect(fillParts({ components: [{ id: "fits", series: [{ values: [99] }] }] }, card)?.components).toEqual([card.components[0]]);
    expect(fillParts({ components: [{ id: "invented", kind: "chart" }] }, card)).toEqual(card);
    expect(fillParts("not a card", card)).toEqual(card);
    expect(fillParts(MENU, card)).toEqual(MENU);
    expect(card.components[0]).toMatchObject({ series: [{ values: CAUSES.map((cause) => Math.round(finding.belief[cause] * 100)) }] });
  });
});
