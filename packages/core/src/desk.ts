import type { Answer, Area, PartnerId } from "./questions.ts";
import { QUESTIONS, QUESTION_BY_ID } from "./questions.ts";
import { countScore, eventScore, gaugeScore, levelOf, shareScore } from "./levels.ts";
import type { TownRecords } from "./town.ts";

type Scorer = (records: TownRecords, area: Area) => number | null;

const SCORERS: Record<string, Scorer> = {
  "water.cloudiness": (r, area) => gaugeScore(r.water.cloudiness[area]),
  "water.works": (r) => eventScore(r.water.works),
  "pharmacy.remedies": (r, area) => countScore(r.pharmacy.remedies[area]),
  "school.absence": (r, area) => countScore(r.school.absence[area]),
  "school.onesite": (r) => shareScore(r.school.largestSchool),
  "clinic.visits": (r, area) => countScore(r.clinic.visits[area]),
  "clinic.household": (r) => shareScore(r.clinic.household),
  "clinic.sharedmeal": (r) => shareScore(r.clinic.sharedMeal),
};

export const scoreQuestion = (records: TownRecords, questionId: string): number | null => {
  const question = QUESTION_BY_ID.get(questionId);
  if (!question) throw new Error(`Unknown question: ${questionId}`);
  const measure = questionId.split(".").slice(0, 2).join(".");
  return SCORERS[measure](records, question.area as Area);
};

export const answerQuestion = (records: TownRecords, questionId: string): Answer => levelOf(scoreQuestion(records, questionId));

export const answerAll = (records: TownRecords): Record<string, Answer> =>
  Object.fromEntries(QUESTIONS.map((q) => [q.id, answerQuestion(records, q.id)]));

export const belongsTo = (partner: PartnerId, questionId: string): boolean => QUESTION_BY_ID.get(questionId)?.partner === partner;
