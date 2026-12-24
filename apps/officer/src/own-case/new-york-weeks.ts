import newYork from "../../../../packages/backtest/results/newYork.json";

export interface RealWeek {
  sunday: string;
  highest: number;
}

const { ordinaryWeeks, replay } = newYork;
const DAY = 86_400_000;
const FIRST = Date.parse(`${ordinaryWeeks.firstDay}T00:00:00Z`);
const strongest = replay.reduce((best, entry) => (entry.probability > best.probability ? entry : best));

export const FIRST_USABLE = ordinaryWeeks.rows[0].levels.lastIndexOf("-") + 1;
export const sundayOf = (week: number): string => new Date(FIRST + (week * 7 + 6) * DAY).toISOString().slice(0, 10);

export const REAL_WEEKS: readonly RealWeek[] = Array.from({ length: ordinaryWeeks.rows[0].levels.length - FIRST_USABLE }, (_, i) => {
  const week = FIRST_USABLE + i;
  return { sunday: sundayOf(week), highest: Math.max(...ordinaryWeeks.rows.map(({ levels }) => Number(levels[week]) || 0)) };
});

export const STRONGEST_WEEK = strongest.week - FIRST_USABLE;
