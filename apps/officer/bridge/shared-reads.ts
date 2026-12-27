import type { Answers, Level } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT, QUESTIONS, QUESTION_BY_ID, Reasoner, findingFrom, meaningOf, nextQuestions } from "@faint-signal/core";
import tables from "@faint-signal/core/tables.json" with { type: "json" };
import type { SharedRead } from "./shared-names.ts";

export interface GivenLevel {
  question: string;
  level: Level;
}

interface Actions {
  register(definition: object): void;
}

const LEVELS: readonly Level[] = [0, 1, 2, 3];
const EVERY_SITE = ["*"];
const CAUTION = "These levels were taken as given, with no signature checked. This says what is worth checking. It never says there is an outbreak. It was tested only on simulated outbreaks.";

const reasoner = new Reasoner(tables);

export const listQuestions = () => ({
  ok: true as const,
  causes: CAUSES.map((id) => ({ cause: CAUSE_TEXT[id].name, meaning: CAUSE_TEXT[id].line })),
  levels: LEVELS.map((level) => ({ level, meaning: meaningOf(level) })),
  questions: QUESTIONS.map(({ id, partner, ask }) => ({ id, organisation: partner, ask })),
});

const problemWith = (levels: readonly GivenLevel[]): string | null => {
  if (!levels.length) return "Send at least one level.";
  const ids = levels.map(({ question }) => question);
  const unknown = ids.find((id) => !QUESTION_BY_ID.has(id));
  if (unknown !== undefined) return `${unknown} is not a question here. Call list_questions for the ids.`;
  if (new Set(ids).size < ids.length) return "The same question appears twice.";
  return levels.every(({ level }) => LEVELS.includes(level)) ? null : "A level is a whole number from 0 to 3.";
};

export const weighLevels = ({ levels }: { levels: readonly GivenLevel[] }) => {
  const reason = problemWith(levels);
  if (reason) return { ok: false as const, reason };
  const answers: Answers = Object.fromEntries(levels.map(({ question, level }) => [question, level]));
  return { ok: true as const, ...findingFrom(reasoner, answers), ask_next: nextQuestions(reasoner, answers), caution: CAUTION };
};

const sharedRead = (name: SharedRead, description: string, inputSchema: object, execute: (input: never) => object): object => ({
  name,
  description,
  effect: "read",
  availability: "bridge",
  callerOrigins: EVERY_SITE,
  inputSchema: { type: "object", additionalProperties: false, ...inputSchema },
  execute,
});

export const registerActions = (actions: Actions): void => {
  actions.register(sharedRead("list_questions", "List the twelve questions this desk can weigh, with their ids, who answers each one, what levels 0 to 3 mean, and the four causes.", { properties: {} }, listQuestions));
  actions.register(
    sharedRead(
      "weigh_levels",
      "Weigh levels you already have. Returns how well each of the four causes fits, the strongest objection, what would lead without each organisation, and which question to ask next. Nothing is stored.",
      {
        required: ["levels"],
        properties: {
          levels: {
            type: "array",
            minItems: 1,
            maxItems: QUESTIONS.length,
            description: "One entry for each question that has an answer. Leave out a question with too few cases to say.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["question", "level"],
              properties: {
                question: { type: "string", enum: QUESTIONS.map(({ id }) => id), description: "The question's id." },
                level: { type: "integer", enum: LEVELS, description: "0 is usual, 3 is far above usual." },
              },
            },
          },
        },
      },
      weighLevels,
    ),
  );
};
