import type { Drill } from "@faint-signal/core";
import type { Panel } from "../investigation/panel.ts";
import { membersOf } from "../investigation/panel.ts";
import type { CaseState } from "../investigation/case-file.ts";
import { caseFile } from "../session.ts";
import { recall, remember } from "./remembered.ts";

const newRef = (): string => `own-${crypto.randomUUID().slice(0, 13)}`;

const LIVE_TITLE = "New York, live";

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

export const openLiveWeek = async (): Promise<void> => {
  const { livePanel } = await import("./new-york-live.ts");
  const { panel, sunday } = await livePanel();
  openPanel(panel, sunday, LIVE_TITLE, `Calls to the city's 311 line in the week to ${longDate(sunday)}, fetched just now. Food poisoning reports stand in for clinic visits, and tap water complaints for cloudiness. Nobody knows the answer.`);
  remember({ kind: "live" });
};

export const isLive = ({ drill, panel }: CaseState): boolean => panel.own && drill.title === LIVE_TITLE;

export const hasOwnCase = (): boolean => caseFile.snapshot().panel.own;

export const reopenNewYork = async (): Promise<void> => {
  const kept = recall();
  if (hasOwnCase()) return;
  if (kept?.kind === "new-york") await openNewYorkWeek(kept.sunday);
  if (kept?.kind === "live") await openLiveWeek();
};
