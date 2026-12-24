import type { Answer, Level } from "./questions.ts";

export const RULES = {
  windowDays: 7,
  baselineDays: 56,
  thresholds: [1, 2, 3.5] as const,
  smallestExpectedCount: 5,
  smallestShareGroup: 10,
} as const;

export const HISTORY_DAYS = RULES.windowDays + RULES.baselineDays;

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);
const mean = (values: readonly number[]): number => sum(values) / values.length;
const variance = (values: readonly number[]): number => {
  const centre = mean(values);
  return sum(values.map((value) => (value - centre) ** 2)) / Math.max(1, values.length - 1);
};

const chunk = (values: readonly number[], size: number): number[][] =>
  Array.from({ length: Math.floor(values.length / size) }, (_, i) => values.slice(i * size, (i + 1) * size));

const split = <T>(series: readonly T[]): { baseline: readonly T[]; window: readonly T[] } => {
  const recent = series.slice(-HISTORY_DAYS);
  if (recent.length < HISTORY_DAYS) throw new Error(`A series needs at least ${HISTORY_DAYS} days.`);
  return { baseline: recent.slice(0, RULES.baselineDays), window: recent.slice(RULES.baselineDays) };
};

export const toLevel = (score: number): Level => RULES.thresholds.filter((threshold) => score >= threshold).length as Level;

export const countScore = (daily: readonly number[]): number | null => {
  const { baseline, window } = split(daily);
  const weeks = chunk(baseline, RULES.windowDays).map(sum);
  const expected = mean(weeks);
  if (expected < RULES.smallestExpectedCount) return null;
  const spread = Math.max(expected, variance(weeks));
  return (sum(window) - expected) / Math.sqrt(spread);
};

export const gaugeScore = (daily: readonly number[]): number => {
  const { baseline, window } = split(daily);
  const weeks = chunk(baseline, RULES.windowDays).map(mean);
  const floor = 0.05 * mean(weeks);
  return (mean(window) - mean(weeks)) / Math.max(floor, Math.sqrt(variance(weeks)));
};

export interface SharePoint {
  part: number;
  whole: number;
}

export const shareScore = (daily: readonly SharePoint[]): number | null => {
  const { baseline, window } = split(daily);
  const whole = sum(window.map((day) => day.whole));
  if (whole < RULES.smallestShareGroup) return null;
  const usual = (sum(baseline.map((day) => day.part)) + 0.5) / (sum(baseline.map((day) => day.whole)) + 1);
  const part = sum(window.map((day) => day.part));
  return (part - whole * usual) / Math.sqrt(whole * usual * (1 - usual));
};

export const eventScore = (daily: readonly number[], days = 14): number => (sum(daily.slice(-days)) > 0 ? RULES.thresholds[2] : 0);

export const levelOf = (score: number | null): Answer => (score === null ? null : toLevel(score));
