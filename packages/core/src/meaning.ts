import type { Answer } from "./questions.ts";

const MEANINGS: Record<string, string> = {
  "0": "usual for this time",
  "1": "a little above usual",
  "2": "clearly above usual",
  "3": "far above usual",
  null: "too few cases to say",
};

export const meaningOf = (answer: Answer): string => MEANINGS[String(answer)];

export const levelText = (answer: Answer): string => (answer === null ? "No level" : `Level ${answer}`);
