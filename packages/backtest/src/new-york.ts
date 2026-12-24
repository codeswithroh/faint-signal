import { readFileSync } from "node:fs";
import { AREAS, DAILY, DECISION, DEFAULT_PRIOR, HISTORY_DAYS, Reasoner, countScore, gaugeScore, toLevel } from "@faint-signal/core";
import type { Answers, Area, Background, Cause, Level, LikelihoodTables, Random } from "@faint-signal/core";

type Measure = "calls" | "absent" | "cloud";

const BOROUGH: Record<Area, string> = { north: "bronx", south: "brooklyn" };
const WEEK_DAYS = 7;

const FIRST_MONDAY = "2015-09-07";
const [header, ...allLines] = readFileSync(new URL("../data/new-york.csv", import.meta.url), "utf8").trim().split("\n");
const lines = allLines.filter((line) => line >= FIRST_MONDAY);

const readColumns = (): Map<string, number[]> => {
  const rows = lines.map((line) => line.split(","));
  return new Map(header.split(",").map((name, i) => [name, rows.map((row) => Number(row[i]))]));
};

const columns = readColumns();
const series = (measure: Measure, area: Area): number[] => columns.get(`${measure}_${BOROUGH[area]}`)!;
const daysOnRecord = series("calls", "north").length;

const total = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0);
const perArea = <T>(build: (area: Area) => T): Record<Area, T> => ({ north: build("north"), south: build("south") });

const sizedTo = (measure: Measure, daily: Record<Area, number>): Record<Area, number[]> =>
  perArea((area) => {
    const real = series(measure, area);
    const scale = daily[area] / (total(real) / daysOnRecord);
    return real.map((value) => value * scale);
  });

const schoolWeekShare = 5 / 7;
const townSized: Background = {
  absence: sizedTo("absent", perArea((area) => DAILY.absence[area] * schoolWeekShare)),
  visits: sizedTo("calls", DAILY.visits),
  cloudiness: sizedTo("cloud", DAILY.cloudiness),
};

const cut = (all: Record<Area, number[]>, start: number): Record<Area, number[]> => perArea((area) => all[area].slice(start, start + HISTORY_DAYS));

export const realBackground = (rng: Random): Background => {
  const start = rng.integer(0, daysOnRecord - HISTORY_DAYS);
  return { absence: cut(townSized.absence, start), visits: cut(townSized.visits, start), cloudiness: cut(townSized.cloudiness, start) };
};

export interface RealWeeks {
  firstDay: string;
  rows: { measure: Measure; area: Area; borough: string; totals: number[]; levels: string }[];
}

const NOT_ENOUGH_HISTORY = "-";
const NO_LEVEL = "?";
const SCORE: Record<Measure, (daily: readonly number[]) => number | null> = { calls: countScore, absent: countScore, cloud: gaugeScore };

const levelAt = (measure: Measure, daily: readonly number[], end: number): string => {
  if (end < HISTORY_DAYS) return NOT_ENOUGH_HISTORY;
  const score = SCORE[measure](daily.slice(end - HISTORY_DAYS, end));
  return score === null ? NO_LEVEL : String(toLevel(score));
};

export const ordinaryWeeks = (): RealWeeks => {
  const starts = Array.from({ length: Math.floor(daysOnRecord / WEEK_DAYS) }, (_, week) => week * WEEK_DAYS);
  return {
    firstDay: FIRST_MONDAY,
    rows: (Object.keys(SCORE) as Measure[]).flatMap((measure) =>
      AREAS.map((area) => {
        const daily = series(measure, area);
        const totals = starts.map((start) => total(daily.slice(start, start + WEEK_DAYS)) / (measure === "cloud" ? WEEK_DAYS : 1));
        return {
          measure,
          area,
          borough: BOROUGH[area],
          totals: totals.map((value) => Number(value.toFixed(measure === "cloud" ? 2 : 0))),
          levels: starts.map((start) => levelAt(measure, daily, start + WEEK_DAYS)).join(""),
        };
      }),
    ),
  };
};

const QUESTION: Record<Measure, string> = { calls: "clinic.visits", absent: "school.absence", cloud: "water.cloudiness" };

export interface Replay {
  week: number;
  leading: Cause;
  probability: number;
  settled: boolean;
}

export const replayWeeks = (tables: LikelihoodTables, { rows }: RealWeeks): Replay[] => {
  const reasoner = new Reasoner(tables, DEFAULT_PRIOR);
  return [...rows[0].levels].flatMap((mark, week) => {
    if (mark === NOT_ENOUGH_HISTORY) return [];
    const answers: Answers = Object.fromEntries(
      rows.map(({ measure, area, levels }) => [`${QUESTION[measure]}.${area}`, levels[week] === NO_LEVEL ? null : (Number(levels[week]) as Level)]),
    );
    const { cause, probability } = reasoner.leading(answers);
    return [{ week, leading: cause, probability: Number(probability.toFixed(3)), settled: probability >= DECISION.confident }];
  });
};
