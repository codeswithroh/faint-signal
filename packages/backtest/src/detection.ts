import { AREAS, HISTORY_DAYS, HOME_WORLD, Random, STATES, countScore, gaugeScore, simulateTown, toLevel } from "@faint-signal/core";
import type { HiddenState, TownRecords, World } from "@faint-signal/core";
import { median, quantile, wilson } from "./statistics.ts";
import type { Rate } from "./statistics.ts";

const WATCH_DAYS = 60;
const START_DAY = 20;
const LATE_LIMIT = 21;

type Method = (scores: readonly number[]) => number;

const total = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0);

export const METHODS: Record<string, { label: string; shares: string; score: Method }> = {
  single: { label: "Best single organisation", shares: "nothing", score: (s) => Math.max(...s) },
  pooled: { label: "All records pooled, summed", shares: "every daily count", score: total },
  capped: { label: "All records pooled, outliers capped", shares: "every daily count", score: (s) => total(s.map((v) => Math.min(3.5, Math.max(0, v)))) },
  levels: { label: "Levels 0 to 3 only", shares: "one level per question", score: (s) => total(s.map(toLevel)) },
};

const dailyScores = (records: TownRecords): number[][] => {
  const upTo = (series: readonly number[], end: number): readonly number[] => series.slice(end - HISTORY_DAYS, end);
  return Array.from({ length: WATCH_DAYS }, (_, day) => {
    const end = HISTORY_DAYS + day + 1;
    return AREAS.flatMap((area) => [
      gaugeScore(upTo(records.water.cloudiness[area], end)),
      ...[records.pharmacy.remedies, records.school.absence, records.clinic.visits].map((series) => countScore(upTo(series[area], end)) ?? 0),
    ]);
  });
};

const watch = (rng: Random, state: HiddenState, world: World): number[][] =>
  dailyScores(simulateTown(rng, { state, world, days: HISTORY_DAYS + WATCH_DAYS, daysSinceStart: WATCH_DAYS - START_DAY }));

const persistentSpikes = (world: World, rng: Random): World => ({ ...world, spikeChance: Math.min(1, world.spikeChance * rng.range(0.7, 1.3)) });

export interface DetectionRow {
  method: string;
  label: string;
  shares: string;
  falseAlarms: Rate;
  withinTen: Rate;
  medianDays: number | null;
}

export interface DetectionResult {
  world: string;
  rows: DetectionRow[];
}

export const testDetection = (name: string, world: World, seed: number, runs: number): DetectionResult => {
  const rng = new Random(seed);
  const quiet = STATES.find((state) => state.cause === "coincidence")!;
  const outbreaks = STATES.filter((state) => state.cause === "water");
  const sample = (state: () => HiddenState): number[][][] => Array.from({ length: runs }, () => watch(rng, state(), persistentSpikes(world, rng)));
  const tuning = sample(() => quiet);
  const heldOutQuiet = sample(() => quiet);
  const heldOutOutbreak = sample(() => rng.pick(outbreaks));

  const rows = Object.entries(METHODS).map(([method, { label, shares, score }]) => {
    const tieBreaker = new Random(seed + 1);
    const peak = (days: number[][]): number => Math.max(...days.map(score)) + tieBreaker.next();
    const threshold = quantile(tuning.map(peak), 0.95);
    const falseAlarms = heldOutQuiet.filter((days) => peak(days) > threshold).length;
    const delays = heldOutOutbreak
      .map((days) => {
        const tie = tieBreaker.next();
        return days.findIndex((scores, day) => day >= START_DAY && score(scores) + tie > threshold) - START_DAY;
      })
      .filter((delay) => delay >= 0 && delay <= LATE_LIMIT);
    return {
      method,
      label,
      shares,
      falseAlarms: wilson(falseAlarms, runs),
      withinTen: wilson(delays.filter((delay) => delay <= 10).length, runs),
      medianDays: delays.length > runs / 2 ? median(delays) : null,
    };
  });
  return { world: name, rows };
};

export const DETECTION_WORLDS: Record<string, World> = {
  "Quiet week-to-week noise": { ...HOME_WORLD, spikeChance: 0.05, stormChance: 0.05 },
  "Everyday local spikes": HOME_WORLD,
  "Frequent local spikes": { ...HOME_WORLD, spikeChance: 0.5, spikeSize: [1.4, 2.4], stormChance: 0.3 },
};
