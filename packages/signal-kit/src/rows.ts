import { countScore, describeQuestion, eventScore, gaugeScore, levelOf, shareScore } from "@faint-signal/core";
import type { Answer, MeasureKind } from "@faint-signal/core";

export interface Row {
  date: string;
  measure: string;
  zone: string;
  value: number;
  whole?: number;
}

const COLUMNS = ["date", "measure", "zone", "value", "whole"] as const;
const REQUIRED = ["date", "value"] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export const measureOf = (questionId: string): string => questionId.split(".")[1];

export const parseCsv = (text: string, fallbackMeasure = ""): Row[] => {
  const [head, ...lines] = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (!head) throw new Error("The file is empty.");
  const names = head.split(",").map((name) => name.trim().toLowerCase());
  const missing = REQUIRED.filter((name) => !names.includes(name));
  if (missing.length) throw new Error(`The first line needs these columns: ${missing.join(", ")}.`);
  const column = Object.fromEntries(COLUMNS.map((name) => [name, names.indexOf(name)]));
  return lines.map((line, index) => {
    const cells = line.split(",").map((cell) => cell.trim());
    const at = (name: (typeof COLUMNS)[number]): string => cells[column[name]] ?? "";
    const value = Number(at("value"));
    if (!DAY.test(at("date"))) throw new Error(`Line ${index + 2}: write the date as YYYY-MM-DD.`);
    if (at("value") === "" || !Number.isFinite(value) || value < 0) throw new Error(`Line ${index + 2}: the value must be a number, zero or more.`);
    const whole = at("whole") === "" ? undefined : Number(at("whole"));
    return { date: at("date"), measure: at("measure") || fallbackMeasure, zone: at("zone").toLowerCase() || "all", value, whole };
  });
};

export const formatCsv = (rows: readonly Row[]): string =>
  [COLUMNS.join(","), ...rows.map((row) => [row.date, row.measure, row.zone, row.value, row.whole ?? ""].join(","))].join("\n");

const dayNumber = (date: string): number => Math.round(Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY);

const daily = (rows: readonly Row[], lastDay: number): { values: number[]; wholes: number[] } => {
  const first = Math.min(...rows.map((row) => dayNumber(row.date)));
  const values = new Array<number>(lastDay - first + 1).fill(0);
  const wholes = [...values];
  for (const row of rows) {
    const slot = dayNumber(row.date) - first;
    values[slot] += row.value;
    wholes[slot] += row.whole ?? 0;
  }
  return { values, wholes };
};

const SCORE_BY_KIND: Record<MeasureKind, (values: number[], wholes: number[]) => number | null> = {
  count: (values) => countScore(values),
  gauge: (values) => gaugeScore(values),
  event: (values) => eventScore(values),
  share: (values, wholes) => shareScore(values.map((part, i) => ({ part, whole: wholes[i] }))),
};

export const answerFromRows = (rows: readonly Row[], questionId: string): Answer => {
  const question = describeQuestion(questionId);
  const chosen = rows.filter((row) => row.measure === measureOf(questionId) && row.zone === question.area);
  if (!chosen.length) return null;
  const lastDay = Math.max(...rows.map((row) => dayNumber(row.date)));
  const { values, wholes } = daily(chosen, lastDay);
  return levelOf(SCORE_BY_KIND[question.kind](values, wholes));
};

export const answerable = (rows: readonly Row[], questionIds: readonly string[]): string[] =>
  questionIds.filter((id) => rows.some((row) => row.measure === measureOf(id) && row.zone === describeQuestion(id).area));
