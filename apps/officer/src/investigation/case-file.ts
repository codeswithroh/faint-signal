import type { Answer, Answers, Belief, Cause, Dissent, Drill, Flip, Leaning, PartnerId, Prior, RankedQuestion, Receipt } from "@faint-signal/core";
import { CAUSE_TEXT, DECISION, DEFAULT_PRIOR, DRILLS, QUESTIONS, Reasoner, describeQuestion } from "@faint-signal/core";
import tables from "@faint-signal/core/tables.json";
import type { Panel } from "./panel.ts";
import { TARROW, membersOf } from "./panel.ts";

export type AskStatus = "planned" | "asking" | "sealed" | "opened" | "declined" | "failed";

export interface Ask {
  questionId: string;
  partner: PartnerId;
  bits: number;
  status: AskStatus;
}

export interface Round {
  number: number;
  asks: Ask[];
  before: Belief;
  after: Belief | null;
}

export interface Opened {
  receipt: Receipt;
  verified: boolean;
  round: number;
}

export interface Brief {
  cause: Cause;
  probability: number;
  zone: "north" | "south" | null;
  settled: boolean;
  objection: string;
  without: Leaning[];
  suspect: PartnerId | null;
  writtenAt: string;
  sampleRequested: boolean;
}

export interface CaseState {
  drill: Drill;
  panel: Panel;
  prior: Prior;
  rounds: Round[];
  opened: Record<string, Opened>;
  brief: Brief | null;
  challenged: boolean;
}

export type NextStep = "ask again" | "brief";

export interface Finding {
  belief: Belief;
  cause: Cause;
  probability: number;
  zone: "north" | "south" | null;
  settled: boolean;
  next: NextStep;
}

const START_DRILL = DRILLS[0];

const blank = (drill: Drill, panel: Panel, prior: Prior): CaseState => ({ drill, panel, prior, rounds: [], opened: {}, brief: null, challenged: false });

export class CaseFile {
  private state: CaseState = blank(START_DRILL, TARROW, DEFAULT_PRIOR);
  private readonly listeners = new Set<() => void>();
  private reasoner = new Reasoner(tables, DEFAULT_PRIOR);

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): CaseState => this.state;

  private update(change: Partial<CaseState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }

  open(drill: Drill, panel: Panel = TARROW): void {
    this.update(blank(drill, panel, this.state.prior));
  }

  restart(): void {
    this.open(this.state.drill, this.state.panel);
  }

  isOpen(drill: Drill): boolean {
    return this.state.drill === drill;
  }

  canAsk(questionId: string): boolean {
    return this.askable.has(questionId);
  }

  private get askable(): ReadonlySet<string> {
    return new Set(membersOf(this.state.panel).flatMap((member) => member.questions));
  }

  setPrior(prior: Prior): void {
    this.reasoner = new Reasoner(tables, prior);
    this.update({ prior });
  }

  get answers(): Answers {
    return Object.fromEntries(Object.entries(this.state.opened).map(([id, { receipt }]) => [id, receipt.level]));
  }

  get currentRound(): Round | undefined {
    return this.state.rounds.at(-1);
  }

  answersThrough(round: number): Answers {
    const kept = Object.entries(this.state.opened).filter(([, opened]) => opened.round <= round);
    return Object.fromEntries(kept.map(([id, { receipt }]) => [id, receipt.level]));
  }

  finding(answers: Answers = this.answers): Finding {
    const { cause, probability } = this.reasoner.leading(answers);
    const settled = probability >= DECISION.confident;
    const askedOut = this.state.rounds.length >= DECISION.maxRounds || this.reasoner.nextRound(answers, this.askable).length === 0;
    return {
      belief: this.reasoner.belief(answers),
      cause,
      probability,
      zone: this.reasoner.zone(answers),
      settled,
      next: settled || askedOut ? "brief" : "ask again",
    };
  }

  suggestions(): RankedQuestion[] {
    return this.reasoner.nextRound(this.answers, this.askable);
  }

  bitsFor(questionId: string): number {
    return questionId in this.answers ? 0 : this.reasoner.expectedBits(this.answers, questionId);
  }

  beliefIf(questionId: string, answer: Answer): Belief {
    return this.reasoner.belief({ ...this.answers, [questionId]: answer });
  }

  plan(questionIds: readonly string[] = []): Round {
    const chosen: RankedQuestion[] = questionIds.length
      ? this.onePerPartner(questionIds).map((id) => ({ question: describeQuestion(id), bits: this.bitsFor(id) }))
      : this.suggestions();
    const open = this.currentRound;
    const reuse = open && !open.after ? 1 : 0;
    const round: Round = {
      number: this.state.rounds.length + 1 - reuse,
      asks: chosen.map(({ question, bits }) => ({ questionId: question.id, partner: question.partner, bits, status: "planned" })),
      before: this.finding().belief,
      after: null,
    };
    this.update({ rounds: [...this.state.rounds.slice(0, this.state.rounds.length - reuse), round], brief: null, challenged: false });
    return round;
  }

  private onePerPartner(questionIds: readonly string[]): string[] {
    const known = QUESTIONS.filter((question) => questionIds.includes(question.id));
    return known.filter((question, i) => known.findIndex((other) => other.partner === question.partner) === i).map((question) => question.id);
  }

  mark(partner: PartnerId, status: AskStatus): void {
    const round = this.currentRound;
    if (!round || round.after) return;
    const asks = round.asks.map((ask) => (ask.partner === partner ? { ...ask, status } : ask));
    this.update({ rounds: [...this.state.rounds.slice(0, -1), { ...round, asks }] });
  }

  openAnswers(receipts: readonly Receipt[]): Finding {
    const round = this.currentRound;
    if (!round) throw new Error("Plan a round first.");
    const opened = { ...this.state.opened };
    for (const receipt of receipts) opened[receipt.question] ??= { receipt, verified: true, round: round.number };
    const got = new Set(receipts.map((receipt) => receipt.question));
    const asks = round.asks.map((ask): Ask => ({
      ...ask,
      status: got.has(ask.questionId) ? "opened" : ask.status === "declined" ? "declined" : "failed",
    }));
    this.state = { ...this.state, opened };
    this.update({ rounds: [...this.state.rounds.slice(0, -1), { ...round, asks, after: this.finding().belief }] });
    return this.finding();
  }

  challenge(): { dissent: Dissent[]; flips: Flip[] } {
    this.update({ challenged: true });
    return this.doubts();
  }

  doubts(): { dissent: Dissent[]; flips: Flip[] } {
    return { dissent: this.reasoner.dissent(this.answers), flips: this.reasoner.flips(this.answers) };
  }

  writeBrief(objection: string): Brief {
    const { cause, probability, zone, settled } = this.finding();
    const brief: Brief = { cause, probability, zone, settled, objection, without: this.reasoner.withoutEach(this.answers), suspect: this.reasoner.suspect(this.answers)?.partner ?? null, writtenAt: new Date().toISOString(), sampleRequested: false };
    this.update({ brief, challenged: true });
    return brief;
  }

  requestSample(): string {
    const { brief } = this.state;
    if (!brief) throw new Error("Write the brief first.");
    this.update({ brief: { ...brief, sampleRequested: true } });
    return CAUSE_TEXT[brief.cause].sample;
  }
}
