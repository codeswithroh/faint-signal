import { describeQuestion } from "@faint-signal/core";

export interface Message {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  name?: string;
}

export interface Step {
  say?: string;
  call?: { tool: string; args: object }[];
}

export type NextStep = (messages: readonly Message[], tools: readonly string[]) => Step;

export type Result = Record<string, unknown>;

export interface Turn {
  request: string;
  tools: readonly string[];
  results: ReadonlyMap<string, Result>;
}

const QUESTION_ID = /\b[a-z]+\.[a-z]+\.[a-z]+\b/;
const ANSWER = "website_answer_question";

export const call = (tool: string, args: object = {}): Step => ({ call: [{ tool, args }] });
export const say = (text: string): Step => ({ say: text });

const readResult = (content: string): Result => {
  try {
    const { result, ...rest } = JSON.parse(content) as Result;
    return (result as Result | undefined) ?? rest;
  } catch {
    return { text: content };
  }
};

export const readTurn = (messages: readonly Message[], tools: readonly string[]): Turn => {
  const from = messages.map(({ role }) => role).lastIndexOf("user");
  const results = new Map(messages.slice(from + 1).filter(({ role }) => role === "tool").map(({ name, content }) => [name!, readResult(content ?? "")]));
  return { request: messages[from]?.content ?? "", tools, results };
};

export const problemIn = (result: Result): string | null => {
  if (result.ok === false) return String(result.reason);
  if (result.status === "cancelled") return "You declined, so nothing changed.";
  if (typeof result.text === "string" && result.text.startsWith("Error")) return result.text;
  return null;
};

const plain = (text: string): string => text.toLowerCase().replace(/[^a-z ]/g, "").trim();

const questionIn = (request: string, listed: readonly string[]): string | undefined =>
  QUESTION_ID.exec(request)?.[0] ?? listed.find((id) => plain(request).includes(plain(describeQuestion(id).ask)));

export const answerQuestion = ({ request, results }: Turn, listed: readonly string[] = []): Step => {
  const result = results.get(ANSWER);
  const question = questionIn(request, listed);
  if (!question) return say(["This desk shares only a level from 0 to 3, and only for the questions on its list.", ...listed.map((id) => `- ${describeQuestion(id).ask}`)].join("\n"));
  if (!result) return call(ANSWER, { question });
  return say(problemIn(result) ?? `${question}: ${result.level}, ${result.meaning}.`);
};
