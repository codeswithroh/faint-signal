import type { Belief, PartnerId, Receipt } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT, DECISION, PARTNERS, QUESTIONS, describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import type { CaseFile, Finding, NextStep } from "./case-file.ts";
import type { Courier } from "../agent/by-hand.ts";
import { collectAnswers } from "../agent/by-hand.ts";
import { RIVER_REQUEST } from "../../outside/outside-sites.ts";
import { isLiveCase } from "./live-case.ts";
import type { ChatCard } from "./chat-card.ts";
import { chatCard, fillParts, nameParts } from "./chat-card.ts";
import { strongestObjection } from "./objection.ts";
import { isGenuine, membersOf, nameIn } from "./panel.ts";
import { PARTNER } from "./partners.ts";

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
  "ask again": "Call render_cruse once with show as its presentation. The desk fills in the chart and the buttons. Then reply to the officer with the leading cause, its percentage and the answer that mattered most, and offer another round. One message has room for one round, so do not plan another yet.",
  brief: "Ask skeptic for its strongest objection, then call website_write_brief.",
};

export const requestText = (questionId: string): string => `Answer question ${questionId}`;

const describeFinding = (finding: Finding): object => ({
  leading_cause: CAUSE_TEXT[finding.cause].name,
  how_well_each_cause_fits: fits(finding.belief),
  zone: finding.zone ?? "not clear",
  settled: finding.settled ? `yes, it passed ${percent(DECISION.confident)}` : `no, nothing has passed ${percent(DECISION.confident)}`,
  next: finding.next,
});

const AFTER_BRIEF = "The brief is on the desk. Call render_cruse once with show as its presentation. The desk fills in the chart and the buttons. Then reply to the officer with the cause worth checking, its percentage and the objection, word for word. Do not write it again and do not request the sample unless the officer asks.";

const BRIEF_UNCHANGED = "This brief was already on the desk and has not changed. Do not draw it again. Answer only what the officer just asked, with the skeptic's objection if you have it.";

const AT_ONCE: Courier = { deliver: () => Promise.resolve() };

export class CaseActions {
  courier: Courier = AT_ONCE;

  constructor(private readonly file: CaseFile) {}

  readonly register = (actions: Actions): void => this.definitions().forEach((definition) => actions.register(definition));

  readonly fillCard = (named: unknown): ChatCard => fillParts(named, this.card);

  private get card(): ChatCard {
    return chatCard(this.file.finding(), !!this.file.snapshot().brief);
  }

  async openReceipts(candidates: readonly unknown[]): Promise<{ finding: Finding; rejected: PartnerId[]; receipts: Receipt[] }> {
    const { drill, panel } = this.file.snapshot();
    const asked = new Set(this.file.currentRound?.asks.map((ask) => ask.questionId));
    const fresh = candidates.filter((item): item is Receipt => !!item && asked.has((item as Receipt).question));
    const checks = await Promise.all(fresh.map((receipt) => isGenuine(panel, receipt, drill.id, drill.endDate)));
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
        name: "ask_added",
        description: "Only for a case the officer opened with organisations of their own. Sends the planned questions to them, checks each signature, and returns how well each cause fits.",
        effect: "write",
        inputSchema: NO_INPUT,
        execute: guarded(() => this.askAdded()),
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
        description: "Write the one-page brief on the desk from the weighed answers. The strongest objection is added for you.",
        effect: "write",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            early: { type: "string", enum: ["yes", "no"], description: "Say yes only when the officer asked for the brief before the case is settled. Otherwise leave it out." },
          },
        },
        execute: guarded<{ early?: "yes" | "no" }>(({ early }) => this.brief(early === "yes")),
      },
      {
        name: "request_sample",
        description: "Send the sample request in the brief. The browser asks the officer to confirm. This site has no lab, so nobody is contacted.",
        effect: "irreversible",
        inputSchema: NO_INPUT,
        execute: guarded(() => ({ no_lab_was_contacted: true, sent: this.file.requestSample() })),
      },
    ];
  }

  private readCase(): object {
    const { drill, panel, rounds, brief } = this.file.snapshot();
    const answers = this.file.answers;
    return {
      place: panel.place,
      case: `${drill.week}: ${drill.opening}`,
      rounds_asked: rounds.length,
      answers: Object.entries(answers).map(([id, level]) => ({ question: describeQuestion(id).ask, level: levelText(level), meaning: meaningOf(level) })),
      ...describeFinding(this.file.finding()),
      brief: brief ? "written" : "not written",
      organisations: membersOf(panel).map(({ id, name, origin }) => ({ name, link: origin, tool: panel.own ? "website_ask_added" : PARTNER[id].network })),
      river_request: isLiveCase(this.file.snapshot()) ? RIVER_REQUEST : null,
      questions: membersOf(panel).flatMap(({ questions }) => questions.map((id) => ({ id, ask: describeQuestion(id).ask, asked: id in answers }))),
    };
  }

  private planRound(questions: string[] = []): object {
    if (questions.some((id) => id in this.file.answers)) throw new Error("That question already has an answer. Read the case for it.");
    if (questions.some((id) => !this.file.canAsk(id))) throw new Error("Nobody in this case can answer that question.");
    if (!questions.length && this.file.finding().next === "brief") {
      return { requests: [], next: "brief", reason: "More questions would add little. Ask skeptic, then write the brief." };
    }
    const round = this.file.plan(questions);
    if (this.file.snapshot().panel.own) {
      return {
        round: round.number,
        questions: round.asks.map((ask) => describeQuestion(ask.questionId).ask),
        do_now: "The officer opened this case with organisations of their own. In your next step call website_ask_added once. It asks them and weighs their answers, so do not call the four desks or website_weigh_answers.",
      };
    }
    const requests = round.asks.map((ask) => ({ tool: PARTNER[ask.partner].network, request: requestText(ask.questionId) }));
    return {
      round: round.number,
      requests,
      do_now: `The round is planned. In your next step call ${requests.map(({ tool, request }) => `${tool} with request "${request}"`).join(", ")}. After they reply, call website_weigh_answers.`,
      sly_data: { case_ref: this.file.snapshot().drill.id },
    };
  }

  private async weigh(context?: CallContext): Promise<object> {
    return this.weighed(READINGS.map((key) => context?.slyData?.[key]));
  }

  private async askAdded(): Promise<object> {
    const round = this.file.currentRound;
    if (!this.file.snapshot().panel.own) throw new Error("This case uses the four desks. Call them instead.");
    if (!round || round.after) throw new Error("Call website_plan_round first.");
    return this.weighed(await collectAnswers(this.file, round, this.courier));
  }

  private async weighed(candidates: readonly unknown[]): Promise<object> {
    const { panel } = this.file.snapshot();
    const { finding, rejected, receipts } = await this.openReceipts(candidates);
    return {
      opened: receipts.map(({ partner, question, level }) => ({
        organisation: nameIn(panel, partner),
        question: describeQuestion(question).short,
        level: levelText(level),
        meaning: meaningOf(level),
      })),
      bad_signatures: rejected.map((id) => nameIn(panel, id)),
      ...describeFinding(finding),
      ...(finding.next === "ask again" && { show: nameParts(this.card) }),
      do_now: AFTER_WEIGHING[finding.next],
    };
  }

  private challenge(): object {
    const { dissent, flips } = this.file.challenge();
    const { cause } = this.file.finding();
    return {
      leading_cause: CAUSE_TEXT[cause].name,
      strongest_objection: strongestObjection(this.file),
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

  private brief(early: boolean): object {
    if (!Object.keys(this.file.answers).length) throw new Error("No answers have been weighed yet.");
    if (this.file.finding().next === "ask again" && !early) {
      throw new Error("The case is not settled, so there is no brief yet. Tell the officer the leading cause and offer another round.");
    }
    const { brief: earlier } = this.file.snapshot();
    const brief = earlier ?? this.file.writeBrief(strongestObjection(this.file));
    return { written: true, cause: CAUSE_TEXT[brief.cause].name, fits: percent(brief.probability), settled: brief.settled, objection: brief.objection, suggested_sample: CAUSE_TEXT[brief.cause].sample, ...(earlier ? { do_now: BRIEF_UNCHANGED } : { show: nameParts(this.card), do_now: AFTER_BRIEF }) };
  }
}
