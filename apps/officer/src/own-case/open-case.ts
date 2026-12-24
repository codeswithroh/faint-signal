import type { Drill } from "@faint-signal/core";
import type { Panel } from "../investigation/panel.ts";
import { membersOf } from "../investigation/panel.ts";
import { caseFile } from "../session.ts";
import { recall, remember } from "./remembered.ts";

const newRef = (): string => `own-${crypto.randomUUID().slice(0, 13)}`;

const longDate = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const openPanel = (panel: Panel, weekEnding: string, title: string, opening: string): void => {
  const drill: Drill = { id: newRef(), week: `Week to ${longDate(weekEnding)}`, endDate: weekEnding, title, opening };
  caseFile.open(drill, panel);
};

export const openOwnCase = (panel: Panel, weekEnding: string): void => {
  const count = membersOf(panel).length;
  openPanel(panel, weekEnding, "Your own case", `${count} ${count === 1 ? "organisation" : "organisations"}, week to ${longDate(weekEnding)}.`);
};

export const openNewYorkWeek = async (sunday: string): Promise<void> => {
  const { newYorkPanel } = await import("./new-york.ts");
  openPanel(await newYorkPanel(sunday), sunday, "New York", `Real records for the week to ${longDate(sunday)}. North is the Bronx, south is Brooklyn. Nobody knows the answer.`);
  remember({ kind: "new-york", sunday });
};

export const hasOwnCase = (): boolean => caseFile.snapshot().panel.own;

export const reopenNewYork = async (): Promise<void> => {
  const kept = recall();
  if (kept?.kind === "new-york" && !hasOwnCase()) await openNewYorkWeek(kept.sunday);
};
