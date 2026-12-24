import { readFileSync } from "node:fs";
import { AREAS, DAILY, HISTORY_DAYS, countScore, gaugeScore, toLevel } from "@faint-signal/core";
import type { Area, Background, Random } from "@faint-signal/core";

type Measure = "calls" | "absent" | "cloud";

const BOROUGH: Record<Area, string> = { north: "bronx", south: "brooklyn" };
const WEEK_DAYS = 7;

const [header, ...lines] = readFileSync(new URL("../data/new-york.csv", import.meta.url), "utf8").trim().split("\n");
const FIRST_DAY = lines[0].split(",")[0];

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
    firstDay: FIRST_DAY,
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
