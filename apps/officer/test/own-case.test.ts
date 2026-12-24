import type { Panel } from "../src/investigation/panel.ts";
import type { Row } from "@faint-signal/signal-kit";
import { DRILLS } from "@faint-signal/core";
import { describe, expect, it } from "vitest";
import { CaseFile } from "../src/investigation/case-file.ts";
import { TARROW, isGenuine, membersOf, nameIn, recordsMember } from "../src/investigation/panel.ts";
import { newYorkPanel } from "../src/own-case/new-york.ts";

const SUNDAY = "2026-03-08";
const DAY = 86_400_000;

const absences = (until = SUNDAY): Row[] =>
  Array.from({ length: 70 }, (_, i) => ({
    date: new Date(Date.parse(until) - (69 - i) * DAY).toISOString().slice(0, 10),
    measure: "absence",
    zone: "north" as const,
    value: i > 62 ? 90 : 20 + (i % 4),
  }));

const school = await recordsMember("school", "Hill School", "A file", absences());
const panel: Panel = { place: "Test town", simulated: false, own: true, members: { school } };
const drill = { ...DRILLS[0], id: "own-test", endDate: SUNDAY };

const opened = (): CaseFile => {
  const file = new CaseFile();
  file.open(drill, panel);
  return file;
};

describe("a case of your own", () => {
  it("offers only the questions the file can answer", () => {
    expect(school.questions).toEqual(["school.absence.north"]);
    const file = opened();
    expect(file.canAsk("school.absence.north")).toBe(true);
    expect(file.canAsk("clinic.visits.north")).toBe(false);
    expect(file.suggestions().map(({ question }) => question.id)).toEqual(["school.absence.north"]);
  });

  it("weighs a signed level and stops when nothing is left to ask", async () => {
    const file = opened();
    file.plan();
    const receipt = await school.ask("school.absence.north", drill.id);
    expect(receipt.level).toBe(3);
    expect(await isGenuine(panel, receipt, drill.id, SUNDAY)).toBe(true);
    expect(file.openAnswers([receipt]).next).toBe("brief");
  });

  it("rejects a level from another week, another case or another signer", async () => {
    const receipt = await school.ask("school.absence.north", drill.id);
    const stranger = await recordsMember("school", "Hill School", "A file", absences());
    expect(await isGenuine(panel, receipt, drill.id, "2026-03-15")).toBe(false);
    expect(await isGenuine(panel, receipt, "own-other", SUNDAY)).toBe(false);
    expect(await isGenuine(panel, { ...receipt, level: 0 }, drill.id, SUNDAY)).toBe(false);
    expect(await isGenuine(panel, await stranger.ask("school.absence.north", drill.id), drill.id, SUNDAY)).toBe(false);
  });

  it("refuses what the organisation does not offer", async () => {
    await expect(school.ask("school.absence.south", drill.id)).rejects.toThrow();
  });

  it("returns to the town when a drill is opened", () => {
    const file = opened();
    file.open(DRILLS[1]);
    expect(file.snapshot().panel).toBe(TARROW);
    expect(file.canAsk("clinic.visits.north")).toBe(true);
  });
});

describe("a real New York week", () => {
  it("has three organisations, none of them a pharmacy, and leans towards water without settling", async () => {
    const sunday = "2018-12-02";
    const city = await newYorkPanel(sunday);
    expect(city.simulated).toBe(false);
    expect(membersOf(city).map(({ id }) => id)).toEqual(["water", "school", "clinic"]);
    expect(nameIn(city, "pharmacy")).toBeTruthy();
    const file = new CaseFile();
    file.open({ ...drill, endDate: sunday }, city);
    let next = "ask again";
    while (next === "ask again") {
      const receipts = await Promise.all(file.plan().asks.map(({ partner, questionId }) => city.members[partner]!.ask(questionId, drill.id)));
      for (const receipt of receipts) expect(await isGenuine(city, receipt, drill.id, sunday)).toBe(true);
      next = file.openAnswers(receipts).next;
    }
    expect(file.finding()).toMatchObject({ cause: "water", settled: false, zone: "south" });
  });
});
