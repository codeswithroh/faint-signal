import type { Level, PartnerId } from "@faint-signal/core";
import { CAUSE_TEXT, PARTNERS, Reasoner, describeQuestion } from "@faint-signal/core";
import tables from "@faint-signal/core/tables.json";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { PARTNER } from "../investigation/partners.ts";
import { BeliefBars } from "../ui/belief-bars.tsx";
import { Dial } from "@faint-signal/look/dial";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { Title, useSeen } from "./reveal.tsx";
import { STORY_LEVELS } from "./story-levels.ts";
import "./weigh-demo.css";

const reasoner = new Reasoner(tables);
const START = Object.fromEntries(PARTNERS.map((id) => [id, STORY_LEVELS[id].level])) as Record<PartnerId, Level>;

export const WeighDemo = () => {
  const [levels, setLevels] = useState(START);
  const [table, seen] = useSeen<HTMLDivElement>(0.35);
  const answers = useMemo(() => Object.fromEntries(PARTNERS.map((id) => [STORY_LEVELS[id].question, levels[id]])), [levels]);
  const { cause } = reasoner.leading(answers);
  const changed = PARTNERS.some((id) => levels[id] !== START[id]);
  return (
    <div className="weigh-demo" ref={table}>
      <div className={`cards${seen ? " seen" : ""}`}>
        {PARTNERS.map((id, i) => {
          const CardIcon = PARTNER_ICON[id];
          return (
            <div className="level-card" key={id} style={{ "--i": i - 1.5, background: "var(--white)" } as object}>
              <p><CardIcon size={20} weight="fill" /> {PARTNER[id].name}</p>
              <Dial answer={levels[id]} size={150} label={describeQuestion(STORY_LEVELS[id].question).short} onSet={(level) => setLevels((now) => ({ ...now, [id]: level }))} />
              <strong>{describeQuestion(STORY_LEVELS[id].question).short}</strong>
            </div>
          );
        })}
      </div>
      <div className="sheet verdict">
        <Title>Four levels can tell one story from another.</Title>
        <BeliefBars belief={reasoner.belief(answers)} />
        <p key={cause} className="verdict-line">{CAUSE_TEXT[cause].line}</p>
        <div className="verdict-try">
          {changed ? (
            <button type="button" className="pill small quiet" onClick={() => setLevels(START)}><ArrowCounterClockwiseIcon size={16} weight="bold" /> Put them back</button>
          ) : (
            <p>Turn the clinic's dial up to 3. If people were already sick at home, the water stops being the best guess.</p>
          )}
        </div>
      </div>
    </div>
  );
};
