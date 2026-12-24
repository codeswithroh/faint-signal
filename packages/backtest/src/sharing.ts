import { CAUSES, HOME_WORLD, PARTNERS, QUESTIONS, Random, STATES, scoreQuestion, simulateTown, toLevel } from "@faint-signal/core";
import type { Background, Cause, World } from "@faint-signal/core";
import { quantile, wilson } from "./statistics.ts";
import type { Rate } from "./statistics.ts";

const FINE_BINS = 24;
const TRAINING_TOWNS = 2500;

type Scores = (number | null)[];
type Coder = (questionIndex: number, score: number | null) => number;

interface Labelled {
  stateIndex: number;
  scores: Scores;
}

const drawScores = (rng: Random, stateIndex: number, world: World, background?: Background): Labelled => {
  const town = simulateTown(rng, { state: STATES[stateIndex], world, background });
  return { stateIndex, scores: QUESTIONS.map((q) => scoreQuestion(town, q.id)) };
};

const levelCoder: Coder = (_, score) => (score === null ? 4 : toLevel(score));

const fineCoder = (training: readonly Labelled[]): Coder => {
  const edges = QUESTIONS.map((_, i) => {
    const values = training.map((town) => town.scores[i]).filter((score): score is number => score !== null);
    return Array.from({ length: FINE_BINS - 1 }, (_unused, k) => quantile(values, (k + 1) / FINE_BINS));
  });
  return (i, score) => (score === null ? FINE_BINS : edges[i].filter((edge) => score >= edge).length);
};

const train = (training: readonly Labelled[], coder: Coder, codes: number): number[][][] => {
  const tables = QUESTIONS.map(() => STATES.map(() => new Array<number>(codes).fill(0.5)));
  for (const { stateIndex, scores } of training) scores.forEach((score, i) => (tables[i][stateIndex][coder(i, score)] += 1));
  return tables.map((byState) =>
    byState.map((row) => {
      const total = row.reduce((sum, n) => sum + n, 0);
      return row.map((n) => Math.log(n / total));
    }),
  );
};

const guess = (tables: number[][][], coder: Coder, scores: Scores, visible: readonly number[]): Cause => {
  const perCause = Object.fromEntries(CAUSES.map((cause) => [cause, 0])) as Record<Cause, number>;
  const logs = STATES.map((state, s) => {
    const siblings = STATES.filter((other) => other.cause === state.cause).length;
    return visible.reduce((sum, i) => sum + tables[i][s][coder(i, scores[i])], -Math.log(siblings));
  });
  const top = Math.max(...logs);
  STATES.forEach((state, s) => (perCause[state.cause] += Math.exp(logs[s] - top)));
  return CAUSES.reduce((best, cause) => (perCause[cause] > perCause[best] ? cause : best));
};

export interface SharingRow {
  view: string;
  label: string;
  accuracy: Rate;
}

export const testSharing = (seed: number, perCause: number, background?: (rng: Random) => Background): SharingRow[] => {
  const rng = new Random(seed);
  const training = STATES.flatMap((_, s) => Array.from({ length: TRAINING_TOWNS }, () => drawScores(rng, s, HOME_WORLD)));
  const towns = CAUSES.flatMap((cause) => {
    const indices = STATES.map((_, i) => i).filter((i) => STATES[i].cause === cause);
    return Array.from({ length: perCause }, () => drawScores(rng, rng.pick(indices), HOME_WORLD, background?.(rng)));
  });
  const fine = fineCoder(training);
  const fineTables = train(training, fine, FINE_BINS + 1);
  const levelTables = train(training, levelCoder, 5);
  const everything = QUESTIONS.map((_, i) => i);
  const accuracy = (tables: number[][][], coder: Coder, visible: readonly number[]): Rate =>
    wilson(towns.filter((town) => guess(tables, coder, town.scores, visible) === STATES[town.stateIndex].cause).length, towns.length);

  return [
    ...PARTNERS.map((partner) => ({
      view: partner,
      label: `The ${partner} alone, with its own full numbers`,
      accuracy: accuracy(fineTables, fine, everything.filter((i) => QUESTIONS[i].partner === partner)),
    })),
    { view: "levels", label: "All four, sharing only levels", accuracy: accuracy(levelTables, levelCoder, everything) },
    { view: "full", label: "All four, sharing full numbers", accuracy: accuracy(fineTables, fine, everything) },
  ];
};
