import type { PartnerId } from "@faint-signal/core";
import { DRILLS, HISTORY_DAYS, Random, STATES, questionsFor, simulateTown } from "@faint-signal/core";
import { answerFromRows, answerable, formatCsv, measureOf, parseCsv, townRows } from "@faint-signal/signal-kit";
import { useCallback, useMemo, useState } from "react";
import { PARTNER } from "../investigation/partners.ts";
import { saveFile } from "../ui/save-file.ts";
import { makeZip } from "./pack-zip.ts";

export interface Records {
  label: string;
  csv: string;
  sample: boolean;
}

const LARGEST_FILE = 5_000_000;

const sampleRecords = (partner: PartnerId): Records => {
  const rng = new Random(crypto.getRandomValues(new Uint32Array(1))[0]);
  return { label: `sample-${partner}.csv`, csv: formatCsv(townRows(simulateTown(rng, { state: rng.pick(STATES) }), partner, DRILLS[0].endDate)), sample: true };
};

const study = (partner: PartnerId, records: Records | null) => {
  if (!records) return null;
  const ids = questionsFor(partner).map(({ id }) => id);
  try {
    const rows = parseCsv(records.csv, measureOf(ids[0]));
    const days = new Set(rows.map((row) => row.date)).size;
    if (days < HISTORY_DAYS) throw new Error(`The file covers ${days} days. The desk needs ${HISTORY_DAYS} to know what usual looks like.`);
    const usable = answerable(rows, ids);
    if (!usable.length) throw new Error(`No row matches a question. Use the measures ${[...new Set(ids.map(measureOf))].join(", ")} with the zones north, south or all.`);
    return { error: null, rows, days, answers: usable.map((id) => ({ id, level: answerFromRows(rows, id) })) };
  } catch (error) {
    return { error: (error as Error).message, rows: [], days: 0, answers: [] };
  }
};

export const useKit = () => {
  const [partner, setPartner] = useState<PartnerId>("water");
  const [name, setName] = useState("");
  const [records, setRecords] = useState<Records | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const result = useMemo(() => study(partner, records), [partner, records]);

  const choose = useCallback((id: PartnerId) => {
    setPartner(id);
    setRecords((now) => (now?.sample ? sampleRecords(id) : null));
    setProgress(null);
  }, []);

  const open = useCallback(async (file: File) => {
    setProgress(null);
    if (file.size > LARGEST_FILE) return setProblem("That file is over 5 MB. Daily totals are enough, so one row per day works.");
    setProblem(null);
    setRecords({ label: file.name, csv: await file.text(), sample: false });
  }, []);

  const useSample = useCallback(() => {
    setProblem(null);
    setProgress(null);
    setRecords(sampleRecords(partner));
  }, [partner]);

  const download = useCallback(async () => {
    if (!records || !result?.answers.length) return;
    const { kind, owns, accent } = PARTNER[partner];
    const title = name.trim() || `My ${kind.toLowerCase()}`;
    setProblem(null);
    try {
      const bytes = await makeZip({ partner, name: title, kind, owns: records.sample ? "simulated records" : owns, accent, questions: result.answers.map(({ id }) => id), csv: records.csv, simulated: records.sample }, setProgress);
      saveFile(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-desk.zip`, bytes, "application/zip");
    } catch (error) {
      setProgress(null);
      setProblem((error as Error).message);
    }
  }, [partner, name, records, result]);

  return { partner, choose, name, setName, records, open, useSample, result, progress, problem, download };
};

export type Kit = ReturnType<typeof useKit>;
