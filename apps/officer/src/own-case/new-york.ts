import type { PartnerId } from "@faint-signal/core";
import type { Row } from "@faint-signal/signal-kit";
import records from "../../../../packages/backtest/data/new-york.csv?raw";
import type { Member, Panel } from "../investigation/panel.ts";
import { recordsMember } from "../investigation/panel.ts";

interface Source {
  id: PartnerId;
  name: string;
  about: string;
  column: string;
  measure: string;
}

const SOURCES: readonly Source[] = [
  { id: "water", name: "City tap water", about: "Real records. Daily cloudiness of tap water, from New York City Open Data.", column: "cloud", measure: "cloudiness" },
  { id: "school", name: "City schools", about: "Real records. Pupils absent each day, from New York City Open Data.", column: "absent", measure: "absence" },
  { id: "clinic", name: "City ambulances", about: "Real records. Ambulance calls for stomach pain, from New York City Open Data.", column: "calls", measure: "visits" },
];
const ZONES = [["north", "bronx"], ["south", "brooklyn"]] as const;
const HISTORY = 13 * 7;
const DAY = 86_400_000;

const [head, ...lines] = records.trim().split("\n");
const names = head.split(",");
const days = lines.map((line) => line.split(","));

const shift = (date: string, by: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + by * DAY).toISOString().slice(0, 10);

const rowsUntil = ({ column, measure }: Source, sunday: string): Row[] => {
  const from = shift(sunday, 1 - HISTORY);
  const window = days.filter(([date]) => date >= from && date <= sunday);
  return ZONES.flatMap(([zone, borough]) => {
    const at = names.indexOf(`${column}_${borough}`);
    return window.flatMap((cells) => (cells[at] === "" ? [] : [{ date: cells[0], measure, zone, value: Number(cells[at]) }]));
  });
};

const spanned = (rows: Row[], { measure }: Source, sunday: string): Row[] => [
  { date: shift(sunday, 1 - HISTORY), measure: `${measure}-opened`, zone: "all", value: 0 },
  ...rows,
  { date: sunday, measure: `${measure}-closed`, zone: "all", value: 0 },
];

export const newYorkPanel = async (sunday: string): Promise<Panel> => {
  const members = await Promise.all(
    SOURCES.map(async (source): Promise<[PartnerId, Member]> => [source.id, await recordsMember(source.id, source.name, source.about, spanned(rowsUntil(source, sunday), source, sunday))]),
  );
  return { place: "New York City, real public records", simulated: false, own: true, members: Object.fromEntries(members) };
};
