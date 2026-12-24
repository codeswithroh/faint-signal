import cases from "../../../../packages/backtest/results/cases.json";
import detection from "../../../../packages/backtest/results/detection.json";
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

export const percent = (rate: number): string => `${Math.round(rate * 100)}%`;
