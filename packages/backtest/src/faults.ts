import { DECISION, DEFAULT_PRIOR, PARTNERS, Random, Reasoner, questionsFor } from "@faint-signal/core";
import type { Answer, LikelihoodTables, PartnerId } from "@faint-signal/core";
import type { Town } from "./attribution.ts";
import { workCase } from "./attribution.ts";
import type { Rate } from "./statistics.ts";
import { wilson } from "./statistics.ts";

const FAULTS = {
  silent: () => null,
  stuck: () => 3,
  random: (_answer: Answer, rng: Random) => rng.integer(0, 3) as Answer,
  inflated: (answer: Answer) => (answer === null ? null : (Math.min(3, answer + 1) as Answer)),
} satisfies Record<string, (answer: Answer, rng: Random) => Answer>;

type Fault = keyof typeof FAULTS;

export interface FaultRow {
  partner: PartnerId | "none";
  fault: Fault | "none";
  accuracy: Rate;
  settled: Rate;
  rightWhenSettled: Rate;
  wronglySettled: Rate;
  trusting: { accuracy: Rate; settled: Rate; rightWhenSettled: Rate; wronglySettled: Rate };
  flagged: Rate;
  flaggedRightly: Rate;
}

interface Ending {
  right: boolean;
  settled: boolean;
  suspect: PartnerId | null;
}

const share = (endings: readonly Ending[], is: (ending: Ending) => boolean): Rate => wilson(endings.filter(is).length, endings.length);

const summary = (endings: readonly Ending[]) => ({
  accuracy: share(endings, ({ right }) => right),
  settled: share(endings, ({ settled }) => settled),
  wronglySettled: share(endings, ({ right, settled }) => settled && !right),
  rightWhenSettled: share(endings.filter(({ settled }) => settled), ({ right }) => right),
});

const spoil = (answers: Record<string, Answer>, partner: PartnerId, fault: Fault, rng: Random): Record<string, Answer> => ({
  ...answers,
  ...Object.fromEntries(questionsFor(partner).map(({ id }) => [id, FAULTS[fault](answers[id], rng)])),
});

export const testFaults = (tables: LikelihoodTables, towns: readonly Town[], seed: number): FaultRow[] => {
  const careful = new Reasoner(tables);
  const trusting = new Reasoner(tables, DEFAULT_PRIOR, 0);
  const work = (reasoner: Reasoner, partner: FaultRow["partner"], fault: FaultRow["fault"]): Ending[] => {
    const rng = new Random(seed);
    return towns.map(({ state, answers }) => {
      const known = workCase(reasoner, partner === "none" || fault === "none" ? answers : spoil(answers, partner, fault, rng));
      const { cause, probability } = reasoner.leading(known);
      return { right: cause === state.cause, settled: probability >= DECISION.confident, suspect: careful.suspect(known)?.partner ?? null };
    });
  };
  const run = (partner: FaultRow["partner"], fault: FaultRow["fault"]): FaultRow => {
    const endings = work(careful, partner, fault);
    return {
      partner,
      fault,
      ...summary(endings),
      trusting: summary(work(trusting, partner, fault)),
      flagged: share(endings, ({ suspect }) => suspect !== null),
      flaggedRightly: share(endings, ({ suspect }) => suspect === partner),
    };
  };
  return [run("none", "none"), ...(Object.keys(FAULTS) as Fault[]).flatMap((fault) => PARTNERS.map((partner) => run(partner, fault)))];
};
