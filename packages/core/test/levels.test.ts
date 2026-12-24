import { describe, expect, it } from "vitest";
import { HISTORY_DAYS, countScore, eventScore, levelOf, shareScore, toLevel } from "../src/index.ts";

const flat = (value: number, week = value): number[] => Array.from({ length: HISTORY_DAYS }, (_, day) => (day < HISTORY_DAYS - 7 ? value : week));

describe("levels", () => {
  it("uses the published thresholds", () => {
    expect([0, 0.99, 1, 2, 3.49, 3.5, 40].map(toLevel)).toEqual([0, 0, 1, 2, 2, 3, 3]);
  });

  it("says nothing when the counts are small enough to point at a person", () => {
    expect(levelOf(countScore(flat(0.2, 1)))).toBeNull();
    expect(levelOf(shareScore(flat(1).map((part) => ({ part, whole: 1 }))))).toBeNull();
  });

  it("rises with the week and ignores a quiet one", () => {
    expect(levelOf(countScore(flat(20)))).toBe(0);
    expect(levelOf(countScore(flat(20, 40)))).toBe(3);
    expect(levelOf(countScore(flat(20, 5)))).toBe(0);
  });

  it("needs nine weeks of history", () => {
    expect(() => countScore([1, 2, 3])).toThrow(String(HISTORY_DAYS));
  });

  it("notices one event in two weeks", () => {
    expect(levelOf(eventScore([...flat(0).slice(1), 1]))).toBe(3);
    expect(levelOf(eventScore([1, ...flat(0).slice(1)]))).toBe(0);
  });
});
