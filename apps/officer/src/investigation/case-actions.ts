import type { Belief, PartnerId, Receipt } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT, DECISION, PARTNERS, QUESTIONS, describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import type { CaseFile, Finding, NextStep } from "./case-file.ts";
import { PARTNER, TOWN_NAME, isGenuine } from "./partners.ts";

interface CallContext {
  slyData?: Record<string, unknown>;
}

interface Actions {
  register(definition: object): void;
}

const NO_INPUT = { type: "object", additionalProperties: false, properties: {} };
const READINGS = PARTNERS.map((id) => `reading_${id}`);

const percent = (value: number): string => `${Math.round(value * 100)}%`;
const fits = (belief: Belief): Record<string, string> =>
  Object.fromEntries(CAUSES.map((cause) => [CAUSE_TEXT[cause].name, percent(belief[cause])]));

const refusal = (error: unknown): object => ({ ok: false, reason: error instanceof Error ? error.message : String(error) });

const guarded = <Args,>(work: (args: Args, context?: CallContext) => object | Promise<object>) =>
  async (args: Args, context?: CallContext): Promise<object> => {
    try {
      return { ok: true, ...(await work(args, context)) };
    } catch (error) {
      return refusal(error);
    }
  };

const AFTER_WEIGHING: Record<NextStep, string> = {
  "ask again": "Reply to the officer now with the leading cause, its percentage and the answer that mattered most, and offer another round. One message has room for one round, so do not plan another yet.",
  brief: "Ask skeptic for its strongest objection, then call website_write_brief with it.",
};

export const requestText = (questionId: string): string => `Answer question ${questionId}`;

const describeFinding = (finding: Finding): object => ({
  leading_cause: CAUSE_TEXT[finding.cause].name,
  how_well_each_cause_fits: fits(finding.belief),
  zone: finding.zone ?? "not clear",
  settled: finding.settled ? `yes, it passed ${percent(DECISION.confident)}` : `no, nothing has passed ${percent(DECISION.confident)}`,
  next: finding.next,
});

export class CaseActions {
  constructor(private readonly file: CaseFile) {}

  readonly register = (actions: Actions): void => this.definitions().forEach((definition) => actions.register(definition));

  async openReceipts(candidates: readonly unknown[]): Promise<{ finding: Finding; rejected: PartnerId[]; receipts: Receipt[] }> {
    const { drill } = this.file.snapshot();
    const asked = new Set(this.file.currentRound?.asks.map((ask) => ask.questionId));
    const fresh = candidates.filter((item): item is Receipt => !!item && asked.has((item as Receipt).question));
    const checks = await Promise.all(fresh.map((receipt) => isGenuine(receipt, drill.id)));
    const receipts = fresh.filter((_, i) => checks[i]);
    const rejected = fresh.filter((_, i) => !checks[i]).map((receipt) => receipt.partner);
    return { finding: this.file.openAnswers(receipts), rejected, receipts };
  }

  private definitions(): object[] {
    return [
      {
        name: "read_case",
        description: "Read the open case: how it started, the answers so far, how well each cause fits, the four organisations with their links, and every question that can be asked.",
        effect: "read",
        inputSchema: NO_INPUT,
        execute: guarded(() => this.readCase()),
      },
      {
        name: "plan_round",
        description: "Start the next round. The desk picks the most useful question for each organisation and returns the exact requests to send. Call it once per round.",
        effect: "write",
        inputSchema: NO_INPUT,
        slyData: { writes: ["case_ref"] },
        execute: guarded(() => this.planRound()),
      },
      {
        name: "plan_question",
        description: "Start a round with one question the officer named. Use it only when the officer asks for that question.",
        effect: "write",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["question"],
          properties: { question: { type: "string", enum: QUESTIONS.map((question) => question.id), description: "The question's id." } },
        },
        slyData: { writes: ["case_ref"] },
        execute: guarded<{ question: string }>(({ question }) => this.planRound([question])),
      },
      {
        name: "weigh_answers",
        description: "Open the signed answers from this round, check each signature, and return how well each cause fits. Call it after the organisations have replied.",
        effect: "write",
        inputSchema: NO_INPUT,
        slyData: { reads: READINGS },
        execute: guarded((_, context) => this.weigh(context)),
      },
      {
        name: "challenge_finding",
        description: "Look for the strongest objection: answers that fit the leading cause badly, and single answers that would overturn it.",
        effect: "read",
        inputSchema: NO_INPUT,
        execute: guarded(() => this.challenge()),
      },
      {
        name: "write_brief",
        description: "Write the one-page brief on the desk from the weighed answers and the skeptic's objection.",
        effect: "write",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["objection"],
          properties: {
            objection: { type: "string", maxLength: 300, description: "The skeptic's strongest objection in one sentence." },
            early: { type: "boolean", description: "True only when the officer asked for the brief before the case is settled." },
          },
        },
        execute: guarded<{ objection: string; early?: boolean }>(({ objection, early }) => this.brief(objection, early)),
      },
      {
        name: "request_sample",
        description: "Send the sample request in the brief. The browser asks the officer to confirm. Tarrow is simulated, so no real lab is contacted.",
        effect: "irreversible",
        inputSchema: NO_INPUT,
        execute: guarded(() => ({ simulated: true, sent: this.file.requestSample() })),
      },
    ];
  }

  private readCase(): object {
    const { drill, rounds, brief } = this.file.snapshot();
    const answers = this.file.answers;
    return {
      town: `${TOWN_NAME} (simulated)`,
      case: `${drill.week}: ${drill.opening}`,
      rounds_asked: rounds.length,
      answers: Object.entries(answers).map(([id, level]) => ({ question: describeQuestion(id).ask, level: levelText(level), meaning: meaningOf(level) })),
      ...describeFinding(this.file.finding()),
      brief: brief ? "written" : "not written",
      organisations: PARTNERS.map((id) => ({ name: PARTNER[id].name, link: PARTNER[id].origin, tool: PARTNER[id].network })),
      questions: QUESTIONS.map(({ id, ask }) => ({ id, ask, asked: id in answers })),
    };
  }

  private planRound(questions: string[] = []): object {
    if (questions.some((id) => id in this.file.answers)) throw new Error("That question already has an answer. Read the case for it.");
    if (!questions.length && this.file.finding().next === "brief") {
      return { requests: [], next: "brief", reason: "More questions would add little. Ask skeptic, then write the brief." };
    }
    const round = this.file.plan(questions);
    const requests = round.asks.map((ask) => ({ tool: PARTNER[ask.partner].network, request: requestText(ask.questionId) }));
    return {
      round: round.number,
      requests,
      do_now: `The round is planned. In your next step call ${requests.map(({ tool, request }) => `${tool} with request "${request}"`).join(", ")}. After they reply, call website_weigh_answers.`,
      sly_data: { case_ref: this.file.snapshot().drill.id },
    };
  }

  private async weigh(context?: CallContext): Promise<object> {
    const { finding, rejected, receipts } = await this.openReceipts(READINGS.map((key) => context?.slyData?.[key]));
    return {
      opened: receipts.map(({ partner, question, level }) => ({
        organisation: PARTNER[partner].name,
        question: describeQuestion(question).short,
        level: levelText(level),
        meaning: meaningOf(level),
      })),
      bad_signatures: rejected.map((id) => PARTNER[id].name),
      ...describeFinding(finding),
      do_now: AFTER_WEIGHING[finding.next],
    };
  }

  private challenge(): object {
    const { dissent, flips } = this.file.challenge();
    const { cause } = this.file.finding();
    return {
      leading_cause: CAUSE_TEXT[cause].name,
      answers_that_fit_badly: dissent.map((item) => ({
        question: describeQuestion(item.questionId).ask,
        level: `${levelText(item.answer)}, ${meaningOf(item.answer)}`,
        chance_if_the_cause_is_right: percent(item.chance),
      })),
      single_answers_that_would_overturn_it: flips.slice(0, 3).map((flip) => ({
        question: describeQuestion(flip.questionId).ask,
        now: levelText(flip.from),
        would_need_to_be: levelText(flip.to),
        then_the_leading_cause_would_be: CAUSE_TEXT[flip.newCause].name,
      })),
    };
  }

  private brief(objection: string, early = false): object {
    if (!Object.keys(this.file.answers).length) throw new Error("No answers have been weighed yet.");
    if (this.file.finding().next === "ask again" && !early) {
      throw new Error("The case is not settled, so there is no brief yet. Tell the officer the leading cause and offer another round.");
    }
    const brief = this.file.writeBrief(objection);
    return { written: true, cause: CAUSE_TEXT[brief.cause].name, fits: percent(brief.probability), settled: brief.settled, suggested_sample: CAUSE_TEXT[brief.cause].sample };
  }
}
