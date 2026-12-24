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

export interface Leaning {
  partner: PartnerId;
  cause: Cause;
  probability: number;
  holds: boolean;
}

export const DECISION = { confident: 0.8, doubt: 0.05, suspect: 0.3, worthAsking: 0.03, maxRounds: 3 } as const;

const EVERY_QUESTION: ReadonlySet<string> = new Set(QUESTION_BY_ID.keys());

const entropy = (belief: Belief): number =>
  CAUSES.reduce((total, cause) => (belief[cause] > 0 ? total - belief[cause] * Math.log2(belief[cause]) : total), 0);

const normalise = (weights: number[]): number[] => {
  const total = weights.reduce((running, weight) => running + weight, 0);
  return weights.map((weight) => weight / total);
};

const partnerOf = (questionId: string): PartnerId => describeQuestion(questionId).partner;

const chanceIfBroken = (answers: readonly Answer[]): number => {
  const all = (value: Answer): number => Number(answers.every((answer) => answer === value));
  return 0.5 * ANSWERS.length ** -answers.length + 0.25 * all(3) + 0.25 * all(0);
};

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

export class Reasoner {
  private readonly statePrior: number[];

  constructor(
    private readonly tables: LikelihoodTables,
    prior: Prior = DEFAULT_PRIOR,
    private readonly doubt: number = DECISION.doubt,
    private readonly states: readonly HiddenState[] = STATES,
  ) {
    const perCause = (cause: Cause): number => states.filter((state) => state.cause === cause).length;
    this.statePrior = normalise(states.map((state) => prior[state.cause] / perCause(state.cause)));
  }

  private likelihood(state: HiddenState, questionId: string, answer: Answer): number {
    return this.tables[questionId][state.id][answerIndex(answer)];
  }

  private stateWeights(answers: Answers): number[] {
    return normalise(this.evidence(answers));
  }

  private byPartner(answers: Answers): { partner: PartnerId; entries: [string, Answer][]; broken: number }[] {
    return PARTNERS.flatMap((partner) => {
      const entries = Object.entries(answers).filter(([id]) => partnerOf(id) === partner);
      return entries.length ? [{ partner, entries, broken: this.doubt * chanceIfBroken(entries.map(([, answer]) => answer)) }] : [];
    });
  }

  private sound(state: HiddenState, entries: readonly [string, Answer][]): number {
    return entries.reduce((chance, [id, answer]) => chance * this.likelihood(state, id, answer), 1 - this.doubt);
  }

  private evidence(answers: Answers): number[] {
    const groups = this.byPartner(answers);
    return this.states.map((state, i) => groups.reduce((chance, { entries, broken }) => chance * (this.sound(state, entries) + broken), this.statePrior[i]));
  }

  broken(answers: Answers): { partner: PartnerId; chance: number }[] {
    const weights = this.stateWeights(answers);
    return this.byPartner(answers)
      .map(({ partner, entries, broken }) => ({ partner, chance: sum(this.states.map((state, i) => (weights[i] * broken) / (this.sound(state, entries) + broken))) }))
      .sort((a, b) => b.chance - a.chance);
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
    const now = this.evidence(answers);
    const before = entropy(this.collapse(normalise(now)));
    const after = ANSWERS.reduce<number>((total, answer) => {
      const joint = this.evidence({ ...answers, [questionId]: answer });
      const chance = sum(joint) / sum(now);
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
        const total = sum(inCause);
        const chance = sum(this.states.map((state, i) => inCause[i] * this.likelihood(state, questionId, answer))) / total;
        return { questionId, answer, chance };
      })
      .filter((item) => item.answer !== null && item.chance < 0.15)
      .sort((a, b) => a.chance - b.chance);
  }

  suspect(answers: Answers): { partner: PartnerId; chance: number } | null {
    const [first] = this.broken(answers);
    return first && first.chance >= DECISION.suspect ? first : null;
  }

  withoutEach(answers: Answers): Leaning[] {
    const { cause } = this.leading(answers);
    return PARTNERS.flatMap((partner) => {
      const entries = Object.entries(answers);
      const rest = entries.filter(([id]) => partnerOf(id) !== partner);
      if (rest.length === entries.length) return [];
      const left = this.leading(Object.fromEntries(rest));
      return [{ partner, ...left, holds: left.cause === cause }];
    });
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
