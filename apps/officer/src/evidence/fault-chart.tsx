import type { PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import { useState } from "react";
import { Figure } from "./figure.tsx";
import type { Fault } from "./results.ts";
import { FAULT_ROWS, HEALTHY, percent } from "./results.ts";
import "./fault-chart.css";

const FAULT_NAMES: Record<Fault, string> = { stuck: "Stuck on the top level", inflated: "Always one level too high", random: "Answering at random", silent: "Gives no level" };
const FAULTS = Object.keys(FAULT_NAMES) as Fault[];
const PARTNER_NAMES: Record<PartnerId, string> = { water: "Water utility", pharmacy: "Pharmacy", school: "Schools", clinic: "Clinic" };

const mistakes = (fault: Fault, partner: PartnerId) => {
  const row = FAULT_ROWS.find((entry) => entry.fault === fault && entry.partner === partner)!;
  return { trusting: row.trusting.wronglySettled.rate, careful: row.wronglySettled.rate };
};

export const FaultChart = () => {
  const [fault, setFault] = useState<Fault>("stuck");
  return (
    <Figure
      wide
      title="What if one organisation is wrong?"
      note={<>The desk gives every organisation a 1 in 20 chance of being broken, so one strange set of answers can’t carry a case. That has a price. With everyone working, it settles <b>{percent(HEALTHY.settled.rate)}</b> of cases instead of <b>{percent(HEALTHY.trusting.settled.rate)}</b>, and is right in <b>{percent(HEALTHY.rightWhenSettled.rate)}</b> of those instead of <b>{percent(HEALTHY.trusting.rightWhenSettled.rate)}</b>.</>}
      numbers={{
        head: ["Broken organisation", "Fault", "Trusting everyone", "This desk"],
        rows: FAULTS.flatMap((id) => PARTNERS.map((partner) => {
          const { trusting, careful } = mistakes(id, partner);
          return [PARTNER_NAMES[partner], FAULT_NAMES[id], percent(trusting), percent(careful)];
        })),
      }}
    >
      <div className="alarm-tabs" role="radiogroup" aria-label="How the organisation is broken">
        {FAULTS.map((id) => <button key={id} type="button" role="radio" aria-checked={id === fault} onClick={() => setFault(id)}>{FAULT_NAMES[id]}</button>)}
      </div>
      <ul className="faults">
        {PARTNERS.map((partner) => {
          const { trusting, careful } = mistakes(fault, partner);
          return (
            <li key={partner} style={{ "--from": Math.min(trusting, careful), "--to": Math.max(trusting, careful), "--trusting": trusting, "--careful": careful } as object}>
              <span>{PARTNER_NAMES[partner]}</span>
              <div className="fault-track" data-hint={`Settled on the wrong cause: ${percent(careful)} for this desk, ${percent(trusting)} when trusting everyone`}>
                <i className="fault-gap" /><i className="fault-dot" data-desk="trusting" /><i className="fault-dot" data-desk="careful" />
              </div>
              <b>{percent(careful)}<small>from {percent(trusting)}</small></b>
            </li>
          );
        })}
      </ul>
      <div className="fault-key">
        <span>Share of cases settled on the wrong cause, from 0% to 100%</span>
        <span><i className="fault-dot" data-desk="careful" /> This desk</span>
        <span><i className="fault-dot" data-desk="trusting" /> Trusting everyone</span>
      </div>
    </Figure>
  );
};
