import type { Area } from "./questions.ts";

export const CAUSES = ["water", "food", "contagion", "coincidence"] as const;
export type Cause = (typeof CAUSES)[number];

export interface CauseText {
  name: string;
  line: string;
  sample: string;
}

export const CAUSE_TEXT: Record<Cause, CauseText> = {
  water: {
    name: "Drinking water",
    line: "Something in the supply is making people ill.",
    sample: "Collect tap and plant samples from the affected zone. Test chlorine on site and send the rest for E. coli and Cryptosporidium.",
  },
  food: {
    name: "Shared food",
    line: "One meal or event reached many people at once.",
    sample: "Ask the clinic for stool samples from three patients who ate at the same event, and hold leftover food if any exists.",
  },
  contagion: {
    name: "Person to person",
    line: "People are passing it on at home and in class.",
    sample: "Ask the clinic for stool samples from three households with more than one case and test for norovirus.",
  },
  coincidence: {
    name: "Coincidence",
    line: "Separate small things happened in the same week.",
    sample: "No sample is needed yet. Ask the same questions again next week.",
  },
};

export interface HiddenState {
  id: string;
  cause: Cause;
  zone: Area | null;
  size: "small" | "large";
  phase: "early" | "late";
}

const zoned = (cause: Cause): HiddenState[] =>
  (["north", "south"] as const).flatMap((zone) => timed(cause, zone));

const timed = (cause: Cause, zone: Area | null): HiddenState[] =>
  (["small", "large"] as const).flatMap((size) =>
    (["early", "late"] as const).map((phase) => ({ id: [cause, zone ?? "any", size, phase].join("-"), cause, zone, size, phase })),
  );

export const STATES: readonly HiddenState[] = [
  ...zoned("water"),
  ...timed("food", null),
  ...zoned("contagion"),
  { id: "coincidence", cause: "coincidence", zone: null, size: "small", phase: "early" },
];

export type Prior = Record<Cause, number>;
export const DEFAULT_PRIOR: Prior = { water: 0.15, food: 0.15, contagion: 0.25, coincidence: 0.45 };
