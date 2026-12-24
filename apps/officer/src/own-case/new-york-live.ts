import type { Row } from "@faint-signal/signal-kit";
import type { Panel } from "../investigation/panel.ts";
import type { RealSource } from "./real-records.ts";
import { firstDayFor, realPanel, shift } from "./real-records.ts";

const FEED = "https://data.cityofnewyork.us/resource/erm2-nwe9.json";
const DAY = 86_400_000;
const PATIENCE = 12_000;
const NORTH: ReadonlySet<string> = new Set(["BRONX", "MANHATTAN"]);
const SOUTH: ReadonlySet<string> = new Set(["BROOKLYN", "QUEENS", "STATEN ISLAND"]);

interface LiveSource extends RealSource {
  complaints: readonly string[];
}

const SOURCES: readonly LiveSource[] = [
  { id: "water", name: "Tap water complaints", about: "Real records. Complaints about tap water made to 311 each day, standing in for cloudiness. North is the Bronx and Manhattan.", measure: "cloudiness", complaints: ["Water Quality", "Drinking Water"] },
  { id: "clinic", name: "Food poisoning reports", about: "Real records. Food poisoning reported to 311 each day, standing in for clinic visits. North is the Bronx and Manhattan.", measure: "visits", complaints: ["Food Poisoning"] },
];

export interface Complaint {
  day: string;
  borough: string;
  complaint_type: string;
  n: string;
}

const zoneOf = (borough: string): "north" | "south" | null => (NORTH.has(borough) ? "north" : SOUTH.has(borough) ? "south" : null);
const ZONES = ["north", "south"] as const;

export const lastFullWeek = (latestDay: string): string => {
  const yesterday = shift(latestDay, -1);
  return shift(yesterday, -new Date(`${yesterday}T00:00:00Z`).getUTCDay());
};

export const rowsFrom = (complaints: readonly Complaint[], { complaints: kinds, measure }: LiveSource, sunday: string): Row[] => {
  const from = firstDayFor(sunday);
  const days = Math.round((Date.parse(sunday) - Date.parse(from)) / DAY) + 1;
  const counts = new Map<string, number>();
  for (const { day, borough, complaint_type, n } of complaints) {
    const key = `${zoneOf(borough)} ${day.slice(0, 10)}`;
    if (kinds.includes(complaint_type)) counts.set(key, (counts.get(key) ?? 0) + Number(n));
  }
  return ZONES.flatMap((zone) => Array.from({ length: days }, (_, i) => {
    const date = shift(from, i);
    return { date, measure, zone, value: counts.get(`${zone} ${date}`) ?? 0 };
  }));
};

const fetchComplaints = async (since: string): Promise<Complaint[]> => {
  const kinds = SOURCES.flatMap(({ complaints }) => complaints).map((kind) => `'${kind}'`).join(",");
  const query = new URLSearchParams({
    $select: "date_trunc_ymd(created_date) as day,borough,complaint_type,count(*) as n",
    $where: `created_date>='${since}' and complaint_type in(${kinds})`,
    $group: "day,borough,complaint_type",
    $limit: "10000",
  });
  const reply = await fetch(`${FEED}?${query}`, { signal: AbortSignal.timeout(PATIENCE) });
  if (!reply.ok) throw new Error("New York's records did not load.");
  return reply.json() as Promise<Complaint[]>;
};

export const livePanelFrom = async (complaints: readonly Complaint[]): Promise<{ panel: Panel; sunday: string }> => {
  if (!complaints.length) throw new Error("New York's records came back empty.");
  const latest = complaints.reduce((day, complaint) => (complaint.day > day ? complaint.day : day), "").slice(0, 10);
  const sunday = lastFullWeek(latest);
  return { sunday, panel: await realPanel(SOURCES, sunday, (source) => rowsFrom(complaints, source, sunday)) };
};

export const livePanel = async (): Promise<{ panel: Panel; sunday: string }> =>
  livePanelFrom(await fetchComplaints(shift(new Date().toISOString().slice(0, 10), -120)));
