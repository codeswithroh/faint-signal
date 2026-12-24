import type { Answers, Belief, Cause, PartnerId, Prior } from "@faint-signal/core";
import { CAUSES, QUESTIONS, Random, Reasoner, STATES, answerAll, simulateTown } from "@faint-signal/core";
import tables from "@faint-signal/core/tables.json";
import { useCallback, useEffect, useRef, useState } from "react";

export interface FreshTown {
  id: number;
  cause: Cause;
  answers: Answers;
}

export interface Verdict {
  answers: Answers;
  belief: Belief;
  guess: Cause;
  right: boolean;
}

export const TOWN_COUNT = 200;
const PER_FRAME = 4;
const EVEN: Prior = { water: 0.25, food: 0.25, contagion: 0.25, coincidence: 0.25 };
const reasoner = new Reasoner(tables, EVEN);

export const judge = (town: FreshTown, sharing: ReadonlySet<PartnerId>): Verdict => {
  const answers = Object.fromEntries(QUESTIONS.filter((question) => sharing.has(question.partner)).map(({ id }) => [id, town.answers[id]]));
  const guess = reasoner.leading(answers).cause;
  return { answers, belief: reasoner.belief(answers), guess, right: guess === town.cause };
};

const draw = (rng: Random, id: number): FreshTown => {
  const cause = CAUSES[id % CAUSES.length];
  const state = rng.pick(STATES.filter((option) => option.cause === cause));
  return { id, cause, answers: answerAll(simulateTown(rng, { state })) };
};

export const useFreshTowns = () => {
  const [towns, setTowns] = useState<FreshTown[]>([]);
  const frame = useRef(0);

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const rng = new Random(crypto.getRandomValues(new Uint32Array(1))[0]);
    const made: FreshTown[] = [];
    const step = (): void => {
      for (let i = 0; i < PER_FRAME; i += 1) made.push(draw(rng, made.length));
      setTowns([...made]);
      if (made.length < TOWN_COUNT) frame.current = requestAnimationFrame(step);
    };
    step();
  }, []);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { towns, run, running: towns.length > 0 && towns.length < TOWN_COUNT };
};
