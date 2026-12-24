import type { PartnerId } from "@faint-signal/core";
import type { Row } from "@faint-signal/signal-kit";
import type { Member, Panel } from "../investigation/panel.ts";
import { recordsMember } from "../investigation/panel.ts";

const HISTORY = 13 * 7;
const DAY = 86_400_000;

export interface RealSource {
  id: PartnerId;
  name: string;
  about: string;
  measure: string;
}

export const shift = (date: string, by: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + by * DAY).toISOString().slice(0, 10);

export const firstDayFor = (sunday: string): string => shift(sunday, 1 - HISTORY);

const spanned = (rows: readonly Row[], measure: string, sunday: string): Row[] => [
  { date: firstDayFor(sunday), measure: `${measure}-opened`, zone: "all", value: 0 },
  ...rows,
  { date: sunday, measure: `${measure}-closed`, zone: "all", value: 0 },
];

export const realPanel = async <Source extends RealSource>(sources: readonly Source[], sunday: string, rowsOf: (source: Source) => Row[]): Promise<Panel> => {
  const members = await Promise.all(
    sources.map(async (source): Promise<[PartnerId, Member]> => [source.id, await recordsMember(source.id, source.name, source.about, spanned(rowsOf(source), source.measure, sunday))]),
  );
  return { place: "New York City, real public records", simulated: false, own: true, members: Object.fromEntries(members) };
};
