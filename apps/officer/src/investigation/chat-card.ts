import type { Cause } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT } from "@faint-signal/core";
import type { Finding } from "./case-file.ts";

const CHART_LABEL: Record<Cause, string> = { water: "Water", food: "Food", contagion: "People", coincidence: "Chance" };

interface Choice {
  title: string;
  value: string;
  subtitle: string;
}

const NEXT_ROUND: Choice = { title: "Ask the next round of questions", value: "next round", subtitle: "One more level from each organisation" };
const DOUBT: Choice = { title: "What would change your mind?", value: "objection", subtitle: "Hear the strongest objection" };
const SAMPLE: Choice = { title: "Request the sample in the brief", value: "sample", subtitle: "The desk asks you before it is marked as sent" };

export interface ChatCard {
  version: 1;
  components: { id: string; [field: string]: unknown }[];
}

export const chatCard = ({ belief, cause }: Finding, written: boolean): ChatCard => {
  const values = CAUSES.map((id) => Math.round(belief[id] * 100));
  return {
    version: 1,
    components: [
      {
        kind: "chart",
        id: "fits",
        title: "How well each cause fits",
        chartType: "bar",
        unit: "%",
        labels: CAUSES.map((id) => CHART_LABEL[id]),
        series: [{ name: "Fit", values }],
        summary: `${CAUSE_TEXT[cause].name} leads at ${values[CAUSES.indexOf(cause)]}%.`,
      },
      { kind: "choice", id: "next", title: "What next?", choosePrefix: "Next", options: written ? [DOUBT, SAMPLE] : [NEXT_ROUND, DOUBT] },
    ],
  };
};

export const MENU: ChatCard = {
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

export const nameParts = ({ version, components }: ChatCard): ChatCard => ({ version, components: components.map(({ id }) => ({ id })) });

const idsIn = (named: unknown): string[] => {
  const { components } = (named ?? {}) as { components?: unknown };
  return Array.isArray(components) ? components.map((part) => part?.id) : [];
};

export const fillParts = (named: unknown, card: ChatCard): ChatCard => {
  const ids = idsIn(named);
  if (ids.includes(MENU.components[0].id)) return MENU;
  const wanted = card.components.filter(({ id }) => ids.includes(id));
  return { version: 1, components: wanted.length ? wanted : card.components };
};
