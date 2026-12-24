import { CAUSES, DECISION, HOME_WORLD, QUESTIONS, Random, Reasoner, STATES, answerAll, simulateTown } from "@faint-signal/core";
import type { Answer, Background, Cause, HiddenState, LikelihoodTables, World } from "@faint-signal/core";
import { wilson } from "./statistics.ts";
import type { Rate } from "./statistics.ts";

export type Strategy = "planned" | "random" | "fixed";

export interface Town {
  state: HiddenState;
  answers: Record<string, Answer>;
}

interface TownSource {
  world?: (rng: Random) => World;
  background?: (rng: Random) => Background;
}

export const drawTowns = (seed: number, perCause: number, { world, background }: TownSource = {}): Town[] => {
  const rng = new Random(seed);
  return CAUSES.flatMap((cause) => {
    const states = STATES.filter((state) => state.cause === cause);
    return Array.from({ length: perCause }, () => {
      const state = rng.pick(states);
      return { state, answers: answerAll(simulateTown(rng, { state, world: world?.(rng) ?? HOME_WORLD, background: background?.(rng) })) };
    });
  });
};

const shuffled = <T>(rng: Random, items: readonly T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = rng.integer(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const orderFor = (strategy: Strategy, reasoner: Reasoner, rng: Random) => {
  const preset = strategy === "random" ? shuffled(rng, QUESTIONS) : QUESTIONS;
  return (known: Record<string, Answer>): string =>
    strategy === "planned" ? reasoner.rank(known)[0].question.id : preset.find((q) => !(q.id in known))!.id;
};

export interface StrategyCurve {
  strategy: Strategy;
  accuracy: Rate[];
}

export const testStrategies = (tables: LikelihoodTables, towns: readonly Town[], seed: number): StrategyCurve[] => {
  const reasoner = new Reasoner(tables, { water: 0.25, food: 0.25, contagion: 0.25, coincidence: 0.25 });
  return (["planned", "random", "fixed"] as const).map((strategy) => {
    const rng = new Random(seed);
    const hits = new Array<number>(QUESTIONS.length).fill(0);
    for (const town of towns) {
      const next = orderFor(strategy, reasoner, rng);
      const known: Record<string, Answer> = {};
      for (let asked = 0; asked < QUESTIONS.length; asked += 1) {
        const id = next(known);
        known[id] = town.answers[id];
        if (reasoner.leading(known).cause === town.state.cause) hits[asked] += 1;
      }
    }
    return { strategy, accuracy: hits.map((count) => wilson(count, towns.length)) };
  });
};

export interface CaseResult {
  accuracy: Rate;
  settled: Rate;
  rightWhenSettled: Rate;
  meanQuestions: number;
  confusion: Record<Cause, Record<Cause | "unsettled", number>>;
  calibration: { claimed: number; observed: number; runs: number }[];
}

export const workCase = (reasoner: Reasoner, answers: Record<string, Answer>): Record<string, Answer> => {
  const known: Record<string, Answer> = {};
  for (let round = 0; round < DECISION.maxRounds; round += 1) {
    const plan = reasoner.nextRound(known);
    if (plan.length === 0) break;
    for (const { question } of plan) known[question.id] = answers[question.id];
    if (reasoner.leading(known).probability >= DECISION.confident) break;
  }
  return known;
};

export const runCases = (tables: LikelihoodTables, towns: readonly Town[]): CaseResult => {
  const reasoner = new Reasoner(tables);
  const confusion = Object.fromEntries(
    CAUSES.map((cause) => [cause, { water: 0, food: 0, contagion: 0, coincidence: 0, unsettled: 0 }]),
  ) as CaseResult["confusion"];
  const bins = Array.from({ length: 5 }, () => ({ claimed: 0, right: 0, runs: 0 }));
  let right = 0;
  let settled = 0;
  let settledRight = 0;
  let questions = 0;

  for (const town of towns) {
    const known = workCase(reasoner, town.answers);
    const { cause, probability } = reasoner.leading(known);
    const correct = cause === town.state.cause;
    const isSettled = probability >= DECISION.confident;
    questions += Object.keys(known).length;
    right += Number(correct);
    settled += Number(isSettled);
    settledRight += Number(isSettled && correct);
    confusion[town.state.cause][isSettled ? cause : "unsettled"] += 1;
    const bin = bins[Math.min(4, Math.max(0, Math.floor((probability - 0.5) * 10)))];
    bin.claimed += probability;
    bin.right += Number(correct);
    bin.runs += 1;
  }

  return {
    accuracy: wilson(right, towns.length),
    settled: wilson(settled, towns.length),
    rightWhenSettled: wilson(settledRight, settled),
    meanQuestions: Number((questions / towns.length).toFixed(1)),
    confusion,
    calibration: bins
      .filter((bin) => bin.runs > 0)
      .map((bin) => ({ claimed: Number((bin.claimed / bin.runs).toFixed(3)), observed: Number((bin.right / bin.runs).toFixed(3)), runs: bin.runs })),
  };
};

export const strangeWorld = (rng: Random): World => ({
  dispersion: rng.range(1.1, 2.4),
  spikeChance: rng.range(0.05, 0.45),
  spikeSize: [rng.range(1.1, 1.5), rng.range(1.7, 2.6)],
  effect: rng.range(0.5, 1.4),
  spill: rng.range(0.05, 0.5),
  stormChance: rng.range(0, 0.35),
  pharmacyResponse: rng.range(0, 1.2),
});

export const mixByPrior = (towns: readonly Town[], prior: Record<Cause, number>): Town[] => {
  const perCause = towns.length / CAUSES.length;
  const largest = Math.max(...Object.values(prior));
  return CAUSES.flatMap((cause) => towns.filter((town) => town.state.cause === cause).slice(0, Math.floor((perCause * prior[cause]) / largest)));
};
