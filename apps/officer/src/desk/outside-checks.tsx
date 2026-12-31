import { ArrowUpRightIcon, ForkKnifeIcon, WavesIcon } from "@phosphor-icons/react";
import { GERMS, OUTSIDE, RIVER_REQUEST, foodRequest } from "../../outside/outside-sites.ts";
import type { OutsideSite } from "../../outside/outside-sites.ts";
import { useAssistant } from "../agent/assistant.tsx";
import { isLiveCase } from "../investigation/live-case.ts";
import type { Desk } from "./use-desk.ts";
import "./outside-checks.css";

const By = ({ site }: { site: OutsideSite }) => (
  <a href={site.page} target="_blank" rel="noreferrer" data-hint={`Opens ${site.name}, another team's site`}>{site.name} <ArrowUpRightIcon size={12} weight="bold" /></a>
);

export const OutsideChecks = ({ desk: { state } }: { desk: Desk }) => {
  const { say, state: agents } = useAssistant();
  const waiting = agents !== "ready";
  return (
    <section className="outside" aria-label="Look beyond the town">
      <h3>Look beyond the town</h3>
      <div>
        <p><ForkKnifeIcon size={17} weight="fill" /> US food recalls <By site={OUTSIDE.food} /></p>
        <div className="outside-picks">
          {GERMS.map((germ) => <button key={germ} type="button" disabled={waiting} onClick={() => say(foodRequest(germ))}>{germ}</button>)}
        </div>
      </div>
      {isLiveCase(state) && (
        <div>
          <p><WavesIcon size={17} weight="fill" /> River and weather <By site={OUTSIDE.river} /></p>
          <div className="outside-picks"><button type="button" disabled={waiting} onClick={() => say(RIVER_REQUEST)}>New York today</button></div>
        </div>
      )}
    </section>
  );
};
