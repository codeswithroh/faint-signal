import { useState } from "react";
import { Figure } from "./figure.tsx";
import { ALARMS, percent } from "./results.ts";

export const AlarmChart = () => {
  const [at, setAt] = useState(0);
  const { rows } = ALARMS[at];
  return (
    <Figure
      wide
      tint="var(--peach)"
      title="We hoped levels would raise the alarm sooner. They don’t."
      note="Share of simulated outbreaks noticed within ten days, with every method held to about one false alarm in twenty. A single organisation watching its own records did best, so this site makes no claim about early warning."
      numbers={{ head: ["Method", ...ALARMS.map((world) => world.world)], rows: rows.map((row, i) => [row.label, ...ALARMS.map((world) => percent(world.rows[i].withinTen.rate))]) }}
    >
      <div className="alarm-tabs" role="radiogroup" aria-label="How noisy the town is">
        {ALARMS.map((world, i) => <button key={world.world} type="button" role="radio" aria-checked={i === at} onClick={() => setAt(i)}>{world.world}</button>)}
      </div>
      <ul className="alarms">
        {rows.map((row) => (
          <li key={row.method} data-ours={row.method === "levels"} data-hint={`${percent(row.falseAlarms.rate)} false alarms. ${row.medianDays ? `Half were noticed by day ${row.medianDays}.` : "Most were never noticed."}`}>
            <span>{row.label}</span><b>{percent(row.withinTen.rate)}</b><i style={{ "--rate": row.withinTen.rate } as object} />
          </li>
        ))}
      </ul>
    </Figure>
  );
};
