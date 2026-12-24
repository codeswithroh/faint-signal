import cases from "../../../../packages/backtest/results/cases.json";
import detection from "../../../../packages/backtest/results/detection.json";
import faults from "../../../../packages/backtest/results/faults.json";
import newYork from "../../../../packages/backtest/results/newYork.json";
import sharing from "../../../../packages/backtest/results/sharing.json";
import strategies from "../../../../packages/backtest/results/strategies.json";

export const CASES = cases.expectedMix;
export const ALARMS = detection;

const LINES = { planned: "Planned by the desk", random: "In random order", fixed: "Down the list" } as const;
export type Order = keyof typeof LINES;

export const ORDERS = (Object.keys(LINES) as Order[]).map((id) => ({
  id,
  label: LINES[id],
  rates: strategies.find((row) => row.strategy === id)!.accuracy.map((entry) => entry.rate),
}));

export type Fault = "stuck" | "inflated" | "random" | "silent";
export const FAULT_ROWS = faults;
export const HEALTHY = faults.find((row) => row.fault === "none")!;

export const percent = (rate: number): string => `${Math.round(rate * 100)}%`;

export const REAL_CITY = newYork.ordinaryWeeks;
export const SETTLED_WEEKS = newYork.replay.filter((entry) => entry.settled).length;

const VIEWS = { clinic: "The clinic alone", levels: "All four, levels only", full: "All four, full numbers" } as const;
const rateFor = (rows: typeof sharing, view: string): number => rows.find((row) => row.view === view)!.accuracy.rate;

export const REAL_RIGHT = Object.entries(VIEWS).map(([view, label]) => ({
  label,
  ours: view === "levels",
  simulated: rateFor(sharing, view),
  real: rateFor(newYork.sharing, view),
}));
