import type { PartnerId } from "@faint-signal/core";
import { HISTORY_DAYS, questionsFor } from "@faint-signal/core";
import type { Row } from "@faint-signal/signal-kit";
import { answerable, daysOnRecord, measureOf, parseCsv } from "@faint-signal/signal-kit";

const LARGEST_FILE = 5_000_000;

export interface ReadRecords {
  rows: Row[];
  days: number;
  questions: string[];
}

export const readRecords = (partner: PartnerId, csv: string): ReadRecords => {
  const ids = questionsFor(partner).map(({ id }) => id);
  const rows = parseCsv(csv, measureOf(ids[0]));
  const days = daysOnRecord(rows);
  if (days < HISTORY_DAYS) throw new Error(`The file covers ${days} days up to its last full week. The desk needs ${HISTORY_DAYS} to know what usual looks like.`);
  const questions = answerable(rows, ids);
  if (!questions.length) throw new Error(`No row matches a question. Use the measures ${[...new Set(ids.map(measureOf))].join(", ")} with the zones north, south or all.`);
  return { rows, days, questions };
};

export const textOf = async (file: File): Promise<string> => {
  if (file.size > LARGEST_FILE) throw new Error("That file is over 5 MB. Daily totals are enough, so one row per day works.");
  return file.text();
};
