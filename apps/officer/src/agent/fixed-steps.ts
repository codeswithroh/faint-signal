import type { ChatCard } from "../investigation/chat-card.ts";

export interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  name?: string;
}

export interface Step {
  say?: string;
  call?: { tool: string; args: object }[];
}

type Result = Record<string, unknown>;

interface Turn {
  request: string;
  tools: readonly string[];
  results: ReadonlyMap<string, Result>;
}

interface Opened {
  organisation: string;
  question: string;
  level: string;
  meaning: string;
}

const QUESTION_ID = /\b[a-z]+\.[a-z]+\.[a-z]+\b/;

const call = (tool: string, args: object = {}): Step => ({ call: [{ tool, args }] });
const say = (text: string): Step => ({ say: text });

const readResult = (content: string): Result => {
  try {
    const { result, ...rest } = JSON.parse(content) as Result;
    return (result as Result | undefined) ?? rest;
  } catch {
    return { text: content };
  }
};

const problemIn = (result: Result): string | null => {
  if (result.ok === false) return String(result.reason);
  if (result.status === "cancelled") return "You declined, so nothing changed.";
  if (typeof result.text === "string" && result.text.startsWith("Error")) return result.text;
  return null;
};

const show = (card: unknown): Step => call("render_cruse", { presentation: card });

const leader = (weighed: Result): string => {
  const cause = String(weighed.leading_cause ?? weighed.cause);
  const fits = weighed.how_well_each_cause_fits as Record<string, string> | undefined;
  return `${cause} fits best, at ${fits?.[cause] ?? weighed.fits}`;
};

const strongest = (weighed: Result): string => {
  const opened = [...((weighed.opened as Opened[] | undefined) ?? [])].sort((a, b) => b.level.localeCompare(a.level));
  return opened.length ? ` The strongest signal this round came from ${opened[0].organisation}: ${opened[0].question.toLowerCase()}, ${opened[0].meaning}.` : "";
};

const challenge = ({ results }: Turn): Step => {
  const result = results.get("website_challenge_finding");
  return result ? say(problemIn(result) ?? String(result.strongest_objection)) : call("website_challenge_finding");
};

const answerQuestion = ({ request, results }: Turn): Step => {
  const result = results.get("website_answer_question");
  const question = QUESTION_ID.exec(request)?.[0];
  if (!question) return say("This desk only answers the questions on its list.");
  if (!result) return call("website_answer_question", { question });
  return say(problemIn(result) ?? `${question}: ${result.level}, ${result.meaning}.`);
};

const objection = ({ results }: Turn): Step => {
  const reply = results.get("skeptic");
  return reply ? say(String(reply.text)) : call("skeptic", { request: "Argue against the leading cause." });
};

const investigate = (turn: Turn): Step => {
  const { tools, results } = turn;
  const plan = results.get("website_plan_round");
  if (!plan) return call("website_plan_round");
  const problem = problemIn(plan);
  if (problem) return say(problem);

  const requests = (plan.requests as { tool: string; request: string }[] | undefined) ?? [];
  const waiting = requests.filter(({ tool }) => tools.includes(tool) && !results.has(tool));
  if (waiting.length) return { call: waiting.map(({ tool, request }) => ({ tool, args: { request } })) };

  const weigher = plan.questions ? "website_ask_added" : "website_weigh_answers";
  const weighed = results.get(weigher);
  if (!weighed && plan.next !== "brief") return call(weigher);
  const refused = weighed && problemIn(weighed);
  if (refused) return say(refused);

  if (weighed?.next === "ask again") {
    return results.has("render_cruse") ? say(`${leader(weighed)}, which is not enough to settle it.${strongest(weighed)} Another round would help.`) : show(weighed.show);
  }

  const doubt = results.get("skeptic");
  if (!doubt) return objection(turn);
  const brief = results.get("website_write_brief");
  if (!brief) return call("website_write_brief");
  const unwritten = problemIn(brief);
  if (unwritten) return say(unwritten);
  return results.has("render_cruse") || !brief.show ? say(`The brief is on the desk. ${leader(brief)}.${weighed ? strongest(weighed) : ""} The best argument against it: ${brief.objection}`) : show(brief.show);
};

const requestSample = ({ results }: Turn): Step => {
  const result = results.get("website_request_sample");
  if (!result) return call("website_request_sample");
  return say(problemIn(result) ?? "The request is marked as sent in the brief. This town has no lab, so nobody was contacted.");
};

const MENU: ChatCard = {
  version: 1,
  components: [
    {
      kind: "choice",
      id: "menu",
      title: "Ask me one of these",
      choosePrefix: "Next",
      options: [
        { title: "Find out what fits this week", value: "round", subtitle: "One round of questions to every organisation" },
        { title: "What would change your mind?", value: "objection", subtitle: "Hear the strongest objection" },
        { title: "Ask the clinic for the ages of its patients", value: "ages", subtitle: "See what happens to a request for records" },
      ],
    },
  ],
};

const offerMenu = ({ results }: Turn): Step =>
  results.has("render_cruse") ? say("Without an AI model I follow fixed steps, so I can't read a question in your own words. These I know.") : show(MENU);

const refuseRecords = (): Step => say("The organisations share only levels from 0 to 3. Nobody here holds names, ages or counts, so there is nothing to ask for.");

const INTENTS: readonly [RegExp, (turn: Turn) => Step][] = [
  [/\b(ages?|names?|address(es)?|counts?|records?|how many)\b/i, refuseRecords],
  [/\b(change your mind|against|objection)\b/i, objection],
  [/\bsample\b/i, requestSample],
  [/\b(next round|what fits|find out|investigate)\b/i, investigate],
];

const front = (turn: Turn): Step => (INTENTS.find(([words]) => words.test(turn.request))?.[1] ?? offerMenu)(turn);

const ROLES: readonly [string, (turn: Turn) => Step][] = [
  ["website_answer_question", answerQuestion],
  ["website_plan_round", front],
  ["website_challenge_finding", challenge],
];

export const nextStep = (messages: readonly Message[], tools: readonly string[]): Step => {
  const from = messages.map(({ role }) => role).lastIndexOf("user");
  const results = new Map(messages.slice(from + 1).filter(({ role }) => role === "tool").map(({ name, content }) => [name!, readResult(content ?? "")]));
  const turn: Turn = { request: messages[from]?.content ?? "", tools, results };
  const role = ROLES.find(([tool]) => tools.includes(tool));
  return role ? role[1](turn) : say("There is nothing for me to do here.");
};
