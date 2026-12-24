import { writeFileSync } from "node:fs";
import { ANSWERS, QUESTIONS, Random, STATES, answerAll, answerIndex, simulateTown } from "@faint-signal/core";
import type { LikelihoodTables } from "@faint-signal/core";

const RUNS_PER_STATE = 4000;
const TRAINING_SEED = 19930405;

const rng = new Random(TRAINING_SEED);
const tables: LikelihoodTables = Object.fromEntries(QUESTIONS.map((q) => [q.id, {}]));

for (const state of STATES) {
  const counts = new Map(QUESTIONS.map((q) => [q.id, new Array<number>(ANSWERS.length).fill(1)]));
  for (let run = 0; run < RUNS_PER_STATE; run += 1) {
    for (const [id, answer] of Object.entries(answerAll(simulateTown(rng, { state })))) counts.get(id)![answerIndex(answer)] += 1;
  }
  for (const [id, row] of counts) tables[id][state.id] = row.map((n) => Number((n / (RUNS_PER_STATE + ANSWERS.length)).toFixed(5)));
}

writeFileSync(new URL("../../core/src/tables.json", import.meta.url), `${JSON.stringify(tables, null, 1)}\n`);
console.log(`Calibrated ${QUESTIONS.length} questions over ${STATES.length} states, ${RUNS_PER_STATE} towns each.`);
