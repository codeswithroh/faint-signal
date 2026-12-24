import sharing from "../../../../packages/backtest/results/sharing.json";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { ViewLink } from "../ui/link.tsx";
import { Title, useSeen } from "./reveal.tsx";
import "./night-test.css";

const ROWS = [
  { view: "water", label: "The water utility alone" },
  { view: "pharmacy", label: "The pharmacy alone" },
  { view: "school", label: "The school alone" },
  { view: "clinic", label: "The clinic alone" },
  { view: "levels", label: "All four, sharing levels" },
  { view: "full", label: "All four, sharing every number" },
].map((row) => ({ ...row, rate: sharing.find((result) => result.view === row.view)!.accuracy.rate }));

const TOWNS = 100;

export const NightTest = () => {
  const [view, setView] = useState("levels");
  const [box, seen] = useSeen<HTMLDivElement>(0.35);
  const chosen = ROWS.find((row) => row.view === view)!;
  const right = Math.round(chosen.rate * TOWNS);
  return (
    <div className="night-test" ref={box}>
      <div>
        <Title>We hid the cause in 6,000 simulated towns and asked for it back.</Title>
        <div className="night-rows" role="radiogroup" aria-label="Who shares what">
          {ROWS.map((row) => (
            <button key={row.view} type="button" role="radio" aria-checked={row.view === view} onClick={() => setView(row.view)} onPointerEnter={() => setView(row.view)}>
              <span>{row.label}</span><b>{Math.round(row.rate * 100)}%</b>
              <i style={{ scale: `${seen ? row.rate : 0} 1` }} />
            </button>
          ))}
        </div>
      </div>
      <figure>
        <div className="windows" aria-hidden="true">
          {Array.from({ length: TOWNS }, (_, i) => <i key={i} className={seen && (i * 37) % TOWNS < right ? "lit" : ""} style={{ transitionDelay: `${(i % 10) * 25 + Math.floor(i / 10) * 25}ms` }} />)}
        </div>
        <figcaption><strong>{right} in 100</strong> towns explained correctly by {chosen.label.toLowerCase().replace("all four,", "all four")}.</figcaption>
      </figure>
      <div className="failed">
        <p>We also tested whether levels raise the alarm sooner. They don't. The best single organisation was faster, so we don't claim it.</p>
        <ViewLink to="evidence" className="pill small quiet">See every test <ArrowRightIcon size={16} weight="bold" /></ViewLink>
      </div>
    </div>
  );
};
