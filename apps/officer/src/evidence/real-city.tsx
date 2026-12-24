import { ArrowRightIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { openNewYorkWeek } from "../own-case/open-case.ts";
import { FIRST_USABLE, sundayOf } from "../own-case/new-york-weeks.ts";
import { goTo } from "../route.ts";
import { Figure } from "./figure.tsx";
import { REAL_CITY, REAL_RIGHT, SETTLED_WEEKS, percent } from "./results.ts";
import "./real-city.css";

type Row = (typeof REAL_CITY.rows)[number];

const DAY = 86_400_000;
const BEFORE = FIRST_USABLE;
const YEAR_WEEKS = 52;
const CELL = 10;
const RECORD: Record<string, { name: string; unit: string }> = {
  calls: { name: "Stomach pain calls", unit: "ambulance calls" },
  absent: { name: "Pupils absent", unit: "pupil days missed" },
  cloud: { name: "Tap water cloudiness", unit: "NTU on average" },
};
const LEVEL_WORDS: Record<string, string> = { "0": "usual for this time", "1": "a little above usual", "2": "clearly above usual", "3": "far above usual", "?": "no level, too little on record", "-": "still building up history" };

const WEEKS = REAL_CITY.rows[0].levels.length;
const YEARS = Array.from({ length: Math.ceil(WEEKS / YEAR_WEEKS) }, (_, year) => year * YEAR_WEEKS);
const dayOf = (week: number): string =>
  new Date(Date.parse(`${REAL_CITY.firstDay}T00:00:00Z`) + week * 7 * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const boroughOf = ({ borough }: Row): string => `${borough[0].toUpperCase()}${borough.slice(1)}`;
const countLevels = (row: Row, level: string): number => [...row.levels].filter((mark) => mark === level).length;
const FIRST_PICK = REAL_CITY.rows.map((row, i) => [i, row.levels.indexOf("3")] as const).find(([, week]) => week > 0) ?? ([0, BEFORE] as const);

interface YearProps {
  from: number;
  picked: readonly [number, number];
  onPick: (row: number, week: number) => void;
}

const Year = ({ from, picked, onPick }: YearProps) => {
  const span = Math.min(YEAR_WEEKS, WEEKS - from);
  const cells = useMemo(
    () => REAL_CITY.rows.flatMap((row, r) => Array.from({ length: span }, (_, i) => <rect key={`${r}-${i}`} data-level={row.levels[from + i]} x={i * CELL + 0.75} y={r * CELL + Math.floor(r / 2) * 4 + 0.75} width={CELL - 1.5} height={CELL - 1.5} rx={2} />)),
    [from, span],
  );
  const pickAt = (event: React.PointerEvent<SVGSVGElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const week = Math.min(span - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * YEAR_WEEKS)));
    const row = Math.min(5, Math.max(0, Math.floor(((event.clientY - box.top) / box.height) * 6)));
    if (from + week >= BEFORE) onPick(row, from + week);
  };
  const [pickedRow, pickedWeek] = picked;
  const here = pickedWeek >= from && pickedWeek < from + span;
  return (
    <div className="city-year">
      <span>From {dayOf(from).split(" ").slice(1).join(" ")}</span>
      <svg viewBox={`0 0 ${YEAR_WEEKS * CELL} ${6 * CELL + 8}`} onPointerMove={pickAt} onPointerDown={pickAt} aria-hidden="true">
        {cells}
        {here && <rect className="chosen" x={(pickedWeek - from) * CELL} y={pickedRow * CELL + Math.floor(pickedRow / 2) * 4} width={CELL} height={CELL} rx={3} />}
      </svg>
    </div>
  );
};

const WeekBars = ({ row, week }: { row: Row; week: number }) => {
  const totals = row.totals.slice(week - BEFORE, week + 1);
  const top = Math.max(...totals, 1);
  return (
    <div className="week-bars">
      {totals.map((total, i) => (
        <i key={i} data-level={i === BEFORE ? row.levels[week] : undefined} style={{ "--tall": total / top } as object} data-hint={`${total.toLocaleString("en-GB")} ${RECORD[row.measure].unit}`} />
      ))}
    </div>
  );
};

export const RealCity = () => {
  const [picked, setPicked] = useState<readonly [number, number]>(FIRST_PICK);
  const row = REAL_CITY.rows[picked[0]];
  const week = picked[1];
  const move = (rows: number, weeks: number): void =>
    setPicked(([r, w]) => [Math.min(5, Math.max(0, r + rows)), Math.min(WEEKS - 1, Math.max(BEFORE, w + weeks))]);
  const keys: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

  return (
    <Figure
      wide
      title="Then we tried it on real New York records."
      note="Four school years of public records from the Bronx and Brooklyn, turned into levels by the same rules the desks use. Each square is one real week. We changed nothing to make it fit."
      numbers={{
        head: ["Record", "Level 0", "Level 1", "Level 2", "Level 3", "No level"],
        rows: REAL_CITY.rows.map((entry) => [`${RECORD[entry.measure].name}, ${boroughOf(entry)}`, ...["0", "1", "2", "3", "?"].map((level) => countLevels(entry, level))]),
      }}
    >
      <div
        className="city-weeks"
        role="slider"
        tabIndex={0}
        aria-label="Pick a real week"
        aria-valuemin={BEFORE}
        aria-valuemax={WEEKS - 1}
        aria-valuenow={week}
        aria-valuetext={`${RECORD[row.measure].name}, ${boroughOf(row)}, week of ${dayOf(week)}, ${LEVEL_WORDS[row.levels[week]]}`}
        onKeyDown={(event) => {
          const step = keys[event.key];
          if (!step) return;
          event.preventDefault();
          move(...step);
        }}
      >
        {YEARS.map((from) => <Year key={from} from={from} picked={picked} onPick={(r, w) => setPicked([r, w])} />)}
      </div>
      <div className="city-key">
        <p>Each year has three pairs of rows: {Object.values(RECORD).map(({ name }) => name.toLowerCase()).join(", ")}. The Bronx sits above Brooklyn.</p>
        <ul>{["0", "1", "2", "3"].map((level) => <li key={level}><i data-level={level} /> {LEVEL_WORDS[level]}</li>)}</ul>
      </div>
      <div className="city-under">
        <div className="city-week">
          <h3>{RECORD[row.measure].name}, {boroughOf(row)}</h3>
          <p>Week of {dayOf(week)}: {row.totals[week].toLocaleString("en-GB")} {RECORD[row.measure].unit}, {LEVEL_WORDS[row.levels[week]]}.</p>
          <WeekBars row={row} week={week} />
          <span className="city-foot">Eight weeks before, then this one</span>
          <button type="button" className="pill small" onClick={() => void openNewYorkWeek(sundayOf(week)).then(() => goTo("desk"))}>Work this week on the desk <ArrowRightIcon size={16} weight="bold" /></button>
        </div>
        <div className="city-right">
          <h3>Outbreaks hidden in those weeks</h3>
          <p>Left alone, the desk settled on something other than coincidence in {SETTLED_WEEKS || "none"} of {WEEKS - BEFORE} real weeks. Then we added simulated outbreaks 6,000 times. It found the right cause this often.</p>
          <ul className="alarms">
            {REAL_RIGHT.map(({ label, ours, simulated, real }) => (
              <li key={label} data-ours={ours} data-hint={`${percent(simulated)} on fully simulated towns`}><span>{label}</span><b>{percent(real)}</b><i style={{ "--rate": real } as object} /></li>
            ))}
          </ul>
          <span className="city-foot">Pharmacy sales aren’t public, so those stayed simulated.</span>
        </div>
      </div>
    </Figure>
  );
};
