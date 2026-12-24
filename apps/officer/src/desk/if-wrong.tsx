import { CAUSE_TEXT } from "@faint-signal/core";
import { PhoneCallIcon } from "@phosphor-icons/react";
import type { Brief } from "../investigation/case-file.ts";
import type { Panel } from "../investigation/panel.ts";
import { nameIn } from "../investigation/panel.ts";
import { CAUSE_LOOK } from "../ui/causes.ts";
import "./if-wrong.css";

export const IfWrong = ({ brief: { without, suspect, cause }, panel }: { brief: Brief; panel: Panel }) => {
  if (without.length < 2) return null;
  const changes = without.filter(({ holds }) => !holds).length;
  return (
    <>
      <h3>If one of them is wrong</h3>
      <p>{changes ? `Leave them out one at a time, and something else leads in ${changes} of ${without.length}.` : `${CAUSE_TEXT[cause].name} still leads whichever one you leave out.`}</p>
      <ul className="if-wrong">
        {without.map((left) => {
          const { icon: CauseIcon, fill } = CAUSE_LOOK[left.cause];
          const share = Math.round(left.probability * 100);
          return (
            <li key={left.partner} data-holds={left.holds} data-hint={`Leave out ${nameIn(panel, left.partner)} and ${CAUSE_TEXT[left.cause].name.toLowerCase()} leads at ${share}%`}>
              <span>Without {nameIn(panel, left.partner)}</span>
              <b><CauseIcon size={16} weight="fill" /> {CAUSE_TEXT[left.cause].name}</b>
              <i style={{ "--share": left.probability, background: fill } as object} /><em>{share}%</em>
            </li>
          );
        })}
      </ul>
      {suspect && <p className="ring-first"><PhoneCallIcon size={20} weight="fill" /> The answers from {nameIn(panel, suspect)} look out of line. Ring them before you act.</p>}
    </>
  );
};
