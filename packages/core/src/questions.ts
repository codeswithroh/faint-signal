export const PARTNERS = ["water", "pharmacy", "school", "clinic"] as const;
export type PartnerId = (typeof PARTNERS)[number];

export const AREAS = ["north", "south"] as const;
export type Area = (typeof AREAS)[number];

export type Level = 0 | 1 | 2 | 3;
export type Answer = Level | null;
export const ANSWERS: readonly Answer[] = [0, 1, 2, 3, null];

export type MeasureKind = "count" | "share" | "gauge" | "event";

export interface Question {
  id: string;
  partner: PartnerId;
  area: Area | "all";
  kind: MeasureKind;
  short: string;
  ask: string;
}

const areaQuestions = (
  partner: PartnerId,
  stem: string,
  kind: MeasureKind,
  short: string,
  ask: string,
): Question[] =>
  AREAS.map((area) => ({
    id: `${partner}.${stem}.${area}`,
    partner,
    area,
    kind,
    short: `${short}, ${area}`,
    ask: ask.replace("{area}", area),
  }));

export const QUESTIONS: readonly Question[] = [
  ...areaQuestions("water", "cloudiness", "gauge", "Water cloudiness", "Was treated water in the {area} zone cloudier than usual this week?"),
  { id: "water.works.all", partner: "water", area: "all", kind: "event", short: "Unplanned works", ask: "Was there any unplanned treatment or pipe work in the last two weeks?" },
  ...areaQuestions("pharmacy", "remedies", "count", "Stomach remedies sold", "Did shops in the {area} zone sell more stomach remedies than usual this week?"),
  ...areaQuestions("school", "absence", "count", "Pupils absent", "Were more pupils absent than usual in the {area} zone this week?"),
  { id: "school.onesite.all", partner: "school", area: "all", kind: "share", short: "One school or many", ask: "Is the absence more concentrated in a single school than usual?" },
  ...areaQuestions("clinic", "visits", "count", "Stomach illness visits", "Were there more stomach illness visits than usual from the {area} zone this week?"),
  { id: "clinic.household.all", partner: "clinic", area: "all", kind: "share", short: "Caught at home", ask: "Do more patients than usual say someone at home was ill first?" },
  { id: "clinic.sharedmeal.all", partner: "clinic", area: "all", kind: "share", short: "Same meal", ask: "Do more patients than usual name the same meal or event?" },
];

export const QUESTION_BY_ID: ReadonlyMap<string, Question> = new Map(QUESTIONS.map((q) => [q.id, q]));

export const questionsFor = (partner: PartnerId): Question[] => QUESTIONS.filter((q) => q.partner === partner);

export const answerIndex = (answer: Answer): number => (answer === null ? 4 : answer);

export const BITS_PER_ANSWER = Math.log2(ANSWERS.length);
