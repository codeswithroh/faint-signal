import type { Row } from "@faint-signal/signal-kit";
import records from "../../../../packages/backtest/data/new-york.csv?raw";
import type { Panel } from "../investigation/panel.ts";
import type { RealSource } from "./real-records.ts";
import { firstDayFor, realPanel } from "./real-records.ts";

interface Source extends RealSource {
  column: string;
}

const SOURCES: readonly Source[] = [
  { id: "water", name: "City tap water", about: "Real records. Daily cloudiness of tap water, from New York City Open Data.", column: "cloud", measure: "cloudiness" },
  { id: "school", name: "City schools", about: "Real records. Pupils absent each day, from New York City Open Data.", column: "absent", measure: "absence" },
  { id: "clinic", name: "City ambulances", about: "Real records. Ambulance calls for stomach pain, from New York City Open Data.", column: "calls", measure: "visits" },
];
const ZONES = [["north", "bronx"], ["south", "brooklyn"]] as const;

const [head, ...lines] = records.trim().split("\n");
const names = head.split(",");
const days = lines.map((line) => line.split(","));

const rowsUntil = ({ column, measure }: Source, sunday: string): Row[] => {
  const from = firstDayFor(sunday);
  const window = days.filter(([date]) => date >= from && date <= sunday);
  return ZONES.flatMap(([zone, borough]) => {
    const at = names.indexOf(`${column}_${borough}`);
    return window.flatMap((cells) => (cells[at] === "" ? [] : [{ date: cells[0], measure, zone, value: Number(cells[at]) }]));
  });
};

export const newYorkPanel = (sunday: string): Promise<Panel> => realPanel(SOURCES, sunday, (source) => rowsUntil(source, sunday));
