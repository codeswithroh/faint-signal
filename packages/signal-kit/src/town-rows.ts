import type { Area, PartnerId, SharePoint, TownRecords } from "@faint-signal/core";
import { AREAS } from "@faint-signal/core";
import type { Row } from "./rows.ts";

const MS_PER_DAY = 86_400_000;

const dated = (endDate: string, length: number): string[] => {
  const end = Date.parse(`${endDate}T00:00:00Z`);
  return Array.from({ length }, (_, i) => new Date(end - (length - 1 - i) * MS_PER_DAY).toISOString().slice(0, 10));
};

const single = (endDate: string, measure: string, zone: string, values: readonly number[]): Row[] =>
  dated(endDate, values.length).map((date, i) => ({ date, measure, zone, value: values[i] }));

const zoned = (endDate: string, measure: string, series: Record<Area, number[]>): Row[] =>
  AREAS.flatMap((area) => single(endDate, measure, area, series[area]));

const shared = (endDate: string, measure: string, series: readonly SharePoint[]): Row[] =>
  dated(endDate, series.length).map((date, i) => ({ date, measure, zone: "all", value: series[i].part, whole: series[i].whole }));

const EXPORTS: Record<PartnerId, (records: TownRecords, endDate: string) => Row[]> = {
  water: ({ water }, end) => [...zoned(end, "cloudiness", water.cloudiness), ...single(end, "works", "all", water.works)],
  pharmacy: ({ pharmacy }, end) => zoned(end, "remedies", pharmacy.remedies),
  school: ({ school }, end) => [...zoned(end, "absence", school.absence), ...shared(end, "onesite", school.largestSchool)],
  clinic: ({ clinic }, end) => [
    ...zoned(end, "visits", clinic.visits),
    ...shared(end, "household", clinic.household),
    ...shared(end, "sharedmeal", clinic.sharedMeal),
  ],
};

export const townRows = (records: TownRecords, partner: PartnerId, endDate: string): Row[] => EXPORTS[partner](records, endDate);
