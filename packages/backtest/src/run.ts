import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { DEFAULT_PRIOR } from "@faint-signal/core";
import type { LikelihoodTables } from "@faint-signal/core";
import { DETECTION_WORLDS, testDetection } from "./detection.ts";
import { drawTowns, mixByPrior, runCases, strangeWorld, testStrategies } from "./attribution.ts";
import { testFaults } from "./faults.ts";
import { testSharing } from "./sharing.ts";
import { ordinaryWeeks, realBackground, replayWeeks } from "./new-york.ts";

const SEEDS = { detection: 7001, home: 7002, strange: 7003, order: 7004, sharing: 7005, newYork: 7006, faults: 7007 } as const;
const DETECTION_RUNS = 2000;
const TOWNS_PER_CAUSE = 1500;

const tables = JSON.parse(readFileSync(new URL("../../core/src/tables.json", import.meta.url), "utf8")) as LikelihoodTables;

const experiments: Record<string, () => unknown> = {
  detection: () => Object.entries(DETECTION_WORLDS).map(([name, world], i) => testDetection(name, world, SEEDS.detection + 100 * i, DETECTION_RUNS)),
  sharing: () => testSharing(SEEDS.sharing, TOWNS_PER_CAUSE),
  strategies: () => testStrategies(tables, drawTowns(SEEDS.home, TOWNS_PER_CAUSE), SEEDS.order),
  newYork: () => {
    const towns = drawTowns(SEEDS.newYork, TOWNS_PER_CAUSE, { background: realBackground });
    const weeks = ordinaryWeeks();
    return {
      ordinaryWeeks: weeks,
      replay: replayWeeks(tables, weeks).filter((entry) => entry.leading !== "coincidence"),
      sharing: testSharing(SEEDS.newYork, TOWNS_PER_CAUSE, realBackground),
      expectedMix: runCases(tables, mixByPrior(towns, DEFAULT_PRIOR)),
    };
  },
  faults: () => testFaults(tables, mixByPrior(drawTowns(SEEDS.faults, TOWNS_PER_CAUSE), DEFAULT_PRIOR), SEEDS.faults),
  cases: () => {
    const home = drawTowns(SEEDS.home, TOWNS_PER_CAUSE);
    return {
      expectedMix: runCases(tables, mixByPrior(home, DEFAULT_PRIOR)),
      evenMix: runCases(tables, home),
      unfamiliarTowns: runCases(tables, drawTowns(SEEDS.strange, TOWNS_PER_CAUSE, { world: strangeWorld })),
    };
  },
};

const wanted = process.argv.slice(2);
const folder = new URL("../results/", import.meta.url);
mkdirSync(folder, { recursive: true });
for (const name of wanted.length ? wanted : Object.keys(experiments)) {
  const result = experiments[name]();
  writeFileSync(new URL(`${name}.json`, folder), `${JSON.stringify(result, null, 1)}\n`);
  console.log(name, JSON.stringify(result));
}
