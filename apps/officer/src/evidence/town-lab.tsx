import type { PartnerId } from "@faint-signal/core";
import { CAUSE_TEXT, PARTNERS, describeQuestion, levelText } from "@faint-signal/core";
import { ArrowsClockwiseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { useSeen } from "../landing/reveal.tsx";
import { PARTNER } from "../investigation/partners.ts";
import { BeliefBars } from "../ui/belief-bars.tsx";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { TOWN_COUNT, judge, useFreshTowns } from "./fresh-towns.ts";
import { percent } from "./results.ts";
import "./town-lab.css";

export const TownLab = () => {
  const { towns, run, running } = useFreshTowns();
  const [sharing, setSharing] = useState<ReadonlySet<PartnerId>>(new Set(PARTNERS));
  const [picked, setPicked] = useState<number | null>(null);
  const [box, seen] = useSeen<HTMLDivElement>(0.3);
  const verdicts = useMemo(() => towns.map((town) => judge(town, sharing)), [towns, sharing]);
  const right = verdicts.filter((verdict) => verdict.right).length;
  const town = picked === null ? undefined : towns[picked];
  const verdict = picked === null ? undefined : verdicts[picked];

  useEffect(() => {
    if (seen) run();
  }, [seen, run]);

  const toggle = (id: PartnerId): void => {
    const next = new Set(sharing);
    if (!next.delete(id)) next.add(id);
    if (next.size) setSharing(next);
  };
  const again = (): void => {
    setPicked(null);
    run();
  };

  return (
    <div className="town-lab" ref={box}>
      <div className="lab-controls">
        <p className="lab-score"><strong>{towns.length ? percent(right / towns.length) : "0%"}</strong><span>{right} of {towns.length} new towns explained correctly</span></p>
        <div className="lab-partners" role="group" aria-label="Who shares levels">
          {PARTNERS.map((id) => {
            const PartnerIcon = PARTNER_ICON[id];
            return <button key={id} type="button" aria-pressed={sharing.has(id)} onClick={() => toggle(id)} data-hint={sharing.has(id) ? "Leave this one out" : "Let this one answer"}><PartnerIcon size={18} weight="fill" /> {PARTNER[id].name}</button>;
          })}
        </div>
        <button type="button" className="pill" disabled={running} onClick={again}>{towns.length ? <ArrowsClockwiseIcon size={18} weight="bold" /> : <PlayIcon size={18} weight="fill" />} {running ? "Making towns" : `Make ${TOWN_COUNT} new towns`}</button>
      </div>
      <div className="lab-towns" role="group" aria-label="Towns. Lit means the cause was found.">
        {Array.from({ length: TOWN_COUNT }, (_, i) => (
          <button key={i} type="button" disabled={!verdicts[i]} className={verdicts[i] ? (verdicts[i].right ? "lit" : "missed") : ""} aria-pressed={picked === i} aria-label={`Town ${i + 1}${verdicts[i] ? (verdicts[i].right ? ", found" : ", missed") : ""}`} onClick={() => setPicked(picked === i ? null : i)}>
            <svg viewBox="0 0 20 22" aria-hidden="true"><path d="M2 21V9L10 1.5 18 9V21Z" /><path className="door" d="M8 21V14H12V21" /></svg>
          </button>
        ))}
      </div>
      <aside className="lab-detail" key={picked}>
        {town && verdict ? (
          <>
            <h3>{verdict.right ? `Town ${town.id + 1}. Found it.` : `Town ${town.id + 1}. Missed it.`}</h3>
            <p>It was {CAUSE_TEXT[town.cause].name.toLowerCase()}. The desk said {CAUSE_TEXT[verdict.guess].name.toLowerCase()}.</p>
            <BeliefBars belief={verdict.belief} />
            <ul>{Object.entries(verdict.answers).map(([id, answer]) => <li key={id} data-level={answer ?? "none"} data-hint={`${describeQuestion(id).short}: ${levelText(answer)}`}>{answer ?? "?"}</li>)}</ul>
          </>
        ) : <p>Pick a house to see what its four organisations said and what the desk made of it.</p>}
      </aside>
    </div>
  );
};
