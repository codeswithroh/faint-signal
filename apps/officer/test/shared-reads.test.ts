import type { Level } from "@faint-signal/core";
import { QUESTIONS } from "@faint-signal/core";
import { describe, expect, it } from "vitest";
import { ACTIONS } from "../network/investigator.ts";
import { SHARED_READS } from "../bridge/shared-names.ts";
import { listQuestions, registerActions, weighLevels } from "../bridge/shared-reads.ts";

const given = (levels: Record<string, number>) => ({ levels: Object.entries(levels).map(([question, level]) => ({ question, level: level as Level })) });

describe("the reads shared with other sites", () => {
  it("are open to every site, change nothing, and are named in the manifest", () => {
    const shared: { name: string; effect: string; callerOrigins: string[] }[] = [];
    registerActions({ register: (definition) => void shared.push(definition as (typeof shared)[number]) });
    expect(shared.map(({ name }) => name)).toEqual([...SHARED_READS]);
    for (const { name, effect, callerOrigins } of shared) {
      expect({ effect, callerOrigins }).toEqual({ effect: "read", callerOrigins: ["*"] });
      expect(ACTIONS).toContain(name);
    }
  });

  it("list every question", () => {
    expect(listQuestions().questions.map(({ id }) => id)).toEqual(QUESTIONS.map(({ id }) => id));
  });

  it("weigh levels another site already has", () => {
    const found = weighLevels(given({ "water.cloudiness.north": 3, "water.works.all": 3, "pharmacy.remedies.north": 3, "clinic.visits.north": 2 }));
    expect(found).toMatchObject({ ok: true, leading: "Drinking water", zone: "north" });
  });

  it("refuse unknown questions, repeats, bad levels and nothing at all", () => {
    const twice = given({ "water.works.all": 1 }).levels;
    for (const levels of [given({ "clinic.names.all": 1 }).levels, given({ "water.works.all": 9 }).levels, [...twice, ...twice], []]) {
      expect(weighLevels({ levels })).toMatchObject({ ok: false });
    }
  });
});
