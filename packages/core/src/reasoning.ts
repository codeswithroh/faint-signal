import type { Cause, HiddenState, Prior } from "./causes.ts";
import { CAUSES, DEFAULT_PRIOR, STATES } from "./causes.ts";
import type { Answer, PartnerId, Question } from "./questions.ts";
import { ANSWERS, PARTNERS, QUESTIONS, QUESTION_BY_ID, answerIndex } from "./questions.ts";

export type LikelihoodTables = Record<string, Record<string, number[]>>;
export type Answers = Readonly<Record<string, Answer>>;
export type Belief = Record<Cause, number>;

export interface RankedQuestion {
  question: Question;
  bits: number;
}

export interface Dissent {
  questionId: string;
  answer: Answer;
  chance: number;
}

export interface Flip {
  questionId: string;
  from: Answer;
  to: Answer;
  newCause: Cause;
}

export const DECISION = { confident: 0.8, worthAsking: 0.03, maxRounds: 3 } as const;

const EVERY_QUESTION: ReadonlySet<string> = new Set(QUESTION_BY_ID.keys());

const entropy = (belief: Belief): number =>
  CAUSES.reduce((total, cause) => (belief[cause] > 0 ? total - belief[cause] * Math.log2(belief[cause]) : total), 0);

const normalise = (weights: number[]): number[] => {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
};

export class Reasoner {
  private readonly statePrior: number[];

  constructor(
    private readonly tables: LikelihoodTables,
    prior: Prior = DEFAULT_PRIOR,
    private readonly states: readonly HiddenState[] = STATES,
  ) {
    const perCause = (cause: Cause): number => states.filter((state) => state.cause === cause).length;
    this.statePrior = normalise(states.map((state) => prior[state.cause] / perCause(state.cause)));
  }

  private likelihood(state: HiddenState, questionId: string, answer: Answer): number {
    return this.tables[questionId][state.id][answerIndex(answer)];
  }

  private stateWeights(answers: Answers): number[] {
    const entries = Object.entries(answers);
    const logs = this.states.map((state, i) =>
      entries.reduce((total, [id, answer]) => total + Math.log(this.likelihood(state, id, answer)), Math.log(this.statePrior[i])),
    );
    const top = Math.max(...logs);
    return normalise(logs.map((value) => Math.exp(value - top)));
  }

  private collapse(weights: readonly number[]): Belief {
    const belief: Belief = { water: 0, food: 0, contagion: 0, coincidence: 0 };
    this.states.forEach((state, i) => {
      belief[state.cause] += weights[i];
    });
    return belief;
  }

  belief(answers: Answers): Belief {
    return this.collapse(this.stateWeights(answers));
  }

  leading(answers: Answers): { cause: Cause; probability: number } {
    const belief = this.belief(answers);
    const cause = CAUSES.reduce((best, next) => (belief[next] > belief[best] ? next : best));
    return { cause, probability: belief[cause] };
  }

  zone(answers: Answers): "north" | "south" | null {
    const { cause } = this.leading(answers);
    const weights = this.stateWeights(answers);
    const share = { north: 0, south: 0 };
    this.states.forEach((state, i) => {
      if (state.cause === cause && state.zone) share[state.zone] += weights[i];
    });
    const total = share.north + share.south;
    if (total === 0) return null;
    if (share.north / total >= 0.8) return "north";
    return share.south / total >= 0.8 ? "south" : null;
  }

  expectedBits(answers: Answers, questionId: string): number {
    const weights = this.stateWeights(answers);
    const before = entropy(this.collapse(weights));
    const after = ANSWERS.reduce<number>((total, answer) => {
      const joint = weights.map((weight, i) => weight * this.likelihood(this.states[i], questionId, answer));
      const chance = joint.reduce((sum, value) => sum + value, 0);
      return chance > 0 ? total + chance * entropy(this.collapse(normalise(joint))) : total;
    }, 0);
    return Math.max(0, before - after);
  }

  rank(answers: Answers, askable: ReadonlySet<string> = EVERY_QUESTION): RankedQuestion[] {
    return QUESTIONS.filter((question) => askable.has(question.id) && !(question.id in answers))
      .map((question) => ({ question, bits: this.expectedBits(answers, question.id) }))
      .sort((a, b) => b.bits - a.bits);
  }

  nextRound(answers: Answers, askable?: ReadonlySet<string>): RankedQuestion[] {
    const ranked = this.rank(answers, askable);
    return PARTNERS.map((partner: PartnerId) => ranked.find((item) => item.question.partner === partner))
      .filter((item): item is RankedQuestion => item !== undefined && item.bits >= DECISION.worthAsking)
      .sort((a, b) => b.bits - a.bits);
  }

  dissent(answers: Answers): Dissent[] {
    const { cause } = this.leading(answers);
    return Object.entries(answers)
      .map(([questionId, answer]) => {
        const { [questionId]: _omitted, ...others } = answers;
        const weights = this.stateWeights(others);
        const inCause = this.states.map((state, i) => (state.cause === cause ? weights[i] : 0));
        const total = inCause.reduce((sum, weight) => sum + weight, 0);
        const chance = this.states.reduce((sum, state, i) => sum + inCause[i] * this.likelihood(state, questionId, answer), 0) / total;
        return { questionId, answer, chance };
      })
      .filter((item) => item.answer !== null && item.chance < 0.15)
      .sort((a, b) => a.chance - b.chance);
  }

  flips(answers: Answers): Flip[] {
    const { cause } = this.leading(answers);
    return Object.entries(answers).flatMap(([questionId, from]) => {
      const change = ANSWERS.filter((to) => to !== null && to !== from)
        .sort((a, b) => Math.abs((a ?? 0) - (from ?? 0)) - Math.abs((b ?? 0) - (from ?? 0)))
        .map((to) => ({ questionId, from, to, newCause: this.leading({ ...answers, [questionId]: to }).cause }))
        .find((flip) => flip.newCause !== cause);
      return change ? [change] : [];
    });
  }
}

export const describeQuestion = (questionId: string): Question => {
  const question = QUESTION_BY_ID.get(questionId);
  if (!question) throw new Error(`Unknown question: ${questionId}`);
  return question;
};
