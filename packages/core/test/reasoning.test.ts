import { describe, expect, it } from "vitest";
import { CAUSES, DRILLS, PARTNERS, QUESTIONS, Reasoner, answerAll } from "../src/index.ts";
import { drillCause, drillRecords } from "../src/drill-truth.ts";
import tables from "../src/tables.json";

const reasoner = new Reasoner(tables);
const total = (belief: Record<string, number>): number => Object.values(belief).reduce((sum, value) => sum + value, 0);

describe("the reasoner", () => {
  it("keeps every belief a share of one", () => {
    expect(total(reasoner.belief({}))).toBeCloseTo(1);
    expect(total(reasoner.belief({ "water.works.all": 3, "clinic.visits.north": 2 }))).toBeCloseTo(1);
  });

  it("does not depend on the order of the answers", () => {
    const answers = Object.entries(answerAll(drillRecords("drill-1")));
    const [forward, backward] = [Object.fromEntries(answers), Object.fromEntries([...answers].reverse())];
    for (const cause of CAUSES) expect(reasoner.belief(forward)[cause]).toBeCloseTo(reasoner.belief(backward)[cause], 10);
  });

  it("never plans two questions for one partner or repeats a question", () => {
    const answers = { "pharmacy.remedies.north": 2 as const };
    const round = reasoner.nextRound(answers);
    expect(new Set(round.map(({ question }) => question.partner)).size).toBe(round.length);
    expect(round.every(({ question }) => !(question.id in answers))).toBe(true);
    expect(round.length).toBeLessThanOrEqual(PARTNERS.length);
  });

  it("has a full set of odds for every question", () => {
    for (const { id } of QUESTIONS) for (const row of Object.values((tables as Record<string, Record<string, number[]>>)[id])) expect(row.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 1);
  });

  it("finds the cause of the first four drills when every question is answered", () => {
    for (const { id } of DRILLS.slice(0, 4)) expect(reasoner.leading(answerAll(drillRecords(id))).cause, id).toBe(drillCause(id));
  });

  it("only reports flips that change the leading cause", () => {
    const answers = answerAll(drillRecords("drill-1"));
    const { cause } = reasoner.leading(answers);
    for (const { questionId, to, newCause } of reasoner.flips(answers)) {
      expect(newCause).not.toBe(cause);
      expect(reasoner.leading({ ...answers, [questionId]: to }).cause).toBe(newCause);
    }
  });

  it("does not let one organisation stuck on the top level settle a quiet week", () => {
    const quiet = Object.fromEntries(QUESTIONS.map(({ id, partner }) => [id, partner === "clinic" ? 3 : 0] as const));
    expect(new Reasoner(tables, undefined, 0).leading(quiet).cause).not.toBe("coincidence");
    expect(reasoner.leading(quiet).cause).toBe("coincidence");
    expect(reasoner.suspect(quiet)?.partner).toBe("clinic");
  });

  it("suspects nobody in the drills", () => {
    for (const { id } of DRILLS) expect(reasoner.suspect(answerAll(drillRecords(id)))).toBeNull();
  });

  it("says what leads without each organisation that answered", () => {
    const answers = { "water.works.all": 3 as const, "clinic.visits.north": 2 as const };
    const left = reasoner.withoutEach(answers);
    expect(left.map(({ partner }) => partner).sort()).toEqual(["clinic", "water"]);
    for (const { cause, holds } of left) expect(holds).toBe(cause === reasoner.leading(answers).cause);
  });
});
