import { STATES } from "./causes.ts";
import type { Cause, HiddenState } from "./causes.ts";
import { Random } from "./random.ts";
import { simulateTown } from "./town.ts";
import type { TownRecords } from "./town.ts";

interface Truth {
  stateId: string;
  seed: string;
}

const TRUTHS: Record<string, Truth> = {
  "drill-1": { stateId: "water-north-large-late", seed: "water-north-large-late#2" },
  "drill-2": { stateId: "food-any-small-early", seed: "food-any-small-early#1" },
  "drill-3": { stateId: "contagion-north-large-late", seed: "contagion-north-large-late#1" },
  "drill-4": { stateId: "coincidence", seed: "coincidence#3" },
  "drill-5": { stateId: "contagion-south-small-early", seed: "contagion-south-small-early#3" },
};

const stateOf = (drillId: string): HiddenState => {
  const truth = TRUTHS[drillId];
  if (!truth) throw new Error(`Unknown drill: ${drillId}`);
  return STATES.find((state) => state.id === truth.stateId)!;
};

export const drillRecords = (drillId: string): TownRecords =>
  simulateTown(Random.fromText(TRUTHS[drillId]?.seed ?? ""), { state: stateOf(drillId) });

export const drillCause = (drillId: string): Cause => stateOf(drillId).cause;
