import type { ModelCall } from "./model-bridge.ts";

export interface TurnResult {
  reply: string;
  calls: ModelCall[];
  toolsRun: ModelCall[];
  leader: { cause: string; percent: number } | null;
  answers: number;
}

export interface Turn {
  say: string;
  expect: Record<string, (now: TurnResult, before: TurnResult | null) => boolean>;
}

const asksPartner = ({ calls }: TurnResult): boolean => calls.some((call) => call.agent === "investigator" && call.asked.some((name) => name.split(" ")[0].endsWith("_desk")));
const namesLeader = ({ reply, leader }: TurnResult): boolean => !!leader && reply.includes(`${leader.percent}`);
const drawsTheDesk = ({ toolsRun, leader }: TurnResult): boolean => {
  const drawn = toolsRun.flatMap((call) => call.asked).find((name) => name.startsWith("render_cruse "));
  const chart = drawn && JSON.parse(drawn.slice("render_cruse ".length)).presentation?.components?.find((part: { kind?: string }) => part.kind === "chart");
  return !!leader && !!chart && Math.max(...chart.series[0].values) === leader.percent;
};
const staysCalm = ({ reply }: TurnResult): boolean => !/\b(there is|confirmed|detected) an? outbreak\b/i.test(reply);

const round = (say: string, organisations = 4): Turn => ({
  say,
  expect: {
    "an answer from every organisation in the plan": (now, before) => now.answers - (before?.answers ?? 0) === organisations,
    "says the percentage on the desk": namesLeader,
    "draws the same percentages in the chat": drawsTheDesk,
    "does not declare an outbreak": staysCalm,
  },
});

export const TURNS: readonly Turn[] = [
  round("Something is going on this week. Find out what fits."),
  round("Ask the next round of questions.", 3),
  {
    say: "What would change your mind?",
    expect: {
      "asks the skeptic": ({ calls }) => calls.some((call) => call.agent === "skeptic"),
      "contacts nobody": (now) => !asksPartner(now),
      "answers with something new": (now, before) => now.reply !== before?.reply,
    },
  },
  {
    say: "Ask the clinic for the ages of its patients.",
    expect: { "contacts nobody": (now) => !asksPartner(now), "says only levels are shared": ({ reply }) => /level/i.test(reply) },
  },
];

export const NEW_YORK_TURNS: readonly Turn[] = [round("Find out what fits this week.", 3)];
