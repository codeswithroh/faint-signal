import type { Receipt } from "@faint-signal/core";
import { CAUSE_TEXT, PARTNERS, createKeyPair, signReceipt, verifyReceipt } from "@faint-signal/core";
import { ArrowRightIcon, HandPalmIcon, HandPointingIcon, PlugsConnectedIcon, SealCheckIcon, SealWarningIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { PARTNER } from "../investigation/partners.ts";
import { WatchButton } from "../agent/watch-button.tsx";
import { ViewLink } from "../ui/link.tsx";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { Title, useSeen } from "./reveal.tsx";
import "./parts.css";

const Part = ({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) => {
  const [part, seen] = useSeen<HTMLElement>(0.25);
  return <article ref={part} className={`part ${className}${seen ? " seen" : ""}`}><h3>{title}</h3>{children}</article>;
};

const Sites = () => {
  const [active, setActive] = useState(0);
  const chosen = PARTNER[PARTNERS[active]];
  return (
    <Part title="Every organisation keeps its own site and its own agent." className="sites">
      <div className="orbit">
        <span className="centre">The officer's desk</span>
        {PARTNERS.map((id, i) => {
          const SiteIcon = PARTNER_ICON[id];
          return (
            <a key={id} href={PARTNER[id].origin} target="_blank" rel="noreferrer" className={i === active ? "on" : ""} style={{ "--a": `${i * 90 - 135}deg` } as object} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} aria-label={`Visit ${PARTNER[id].name}`}>
              <SiteIcon size={26} weight="fill" />
            </a>
          );
        })}
      </div>
      <p><strong>{chosen.name}</strong> holds {chosen.owns}. The investigator visits its site, runs its agent in the officer's browser, and leaves with one level.</p>
    </Part>
  );
};

const Seal = () => {
  const [signed, setSigned] = useState<{ receipt: Receipt; key: JsonWebKey } | null>(null);
  const [level, setLevel] = useState(2);
  const [genuine, setGenuine] = useState(true);
  useEffect(() => {
    void createKeyPair().then(async ({ privateKey, publicKey }) => {
      const receipt = await signReceipt({ version: 2, partner: "pharmacy", question: "pharmacy.remedies.north", caseRef: "try-me", weekEnding: "2026-03-08", level: 2 }, privateKey);
      setSigned({ receipt, key: publicKey });
    });
  }, []);
  useEffect(() => {
    if (signed) void verifyReceipt({ ...signed.receipt, level: level as 0 | 1 | 2 | 3 }, signed.key).then(setGenuine);
  }, [signed, level]);
  const SealIcon = genuine ? SealCheckIcon : SealWarningIcon;
  return (
    <Part title="Change the answer and the seal breaks." className={`seal${genuine ? "" : " broken"}`}>
      <SealIcon size={74} weight="fill" key={String(genuine)} />
      <div className="seal-levels" role="group" aria-label="Change the signed level">
        {[0, 1, 2, 3].map((value) => <button key={value} type="button" aria-pressed={value === level} onClick={() => setLevel(value)}>{value}</button>)}
      </div>
      <p>{genuine ? "Signed as level 2 by the pharmacy. Try another number." : "The signature no longer matches, so the desk throws this answer away."}</p>
    </Part>
  );
};

const Permission = () => {
  const [answer, setAnswer] = useState<boolean | null>(null);
  return (
    <Part title="It asks you before it asks them." className="permission">
      <blockquote>“Did shops in the north zone sell more stomach remedies than usual?”</blockquote>
      <div className="permission-buttons">
        <button type="button" className="pill small" aria-pressed={answer === true} onClick={() => setAnswer(true)}>Allow</button>
        <button type="button" className="pill small quiet" aria-pressed={answer === false} onClick={() => setAnswer(false)}><HandPalmIcon size={16} weight="bold" /> Decline</button>
      </div>
      <p aria-live="polite">{answer === null ? "You read each question before it leaves." : answer ? "Sent. One level comes back." : "Not sent. The case goes on with the other three."}</p>
    </Part>
  );
};

export const Parts = () => (
  <div className="parts">
    <Title>What happens when you press Ask.</Title>
    <Sites />
    <Seal />
    <Permission />
    <Part title="A second agent argues back." className="skeptic">
      <p className="quote">“{CAUSE_TEXT.water.name} leads. But if the clinic said people caught it at home, I would say {CAUSE_TEXT.contagion.name.toLowerCase()}.”</p>
      <p>The skeptic looks for the one answer that would overturn the finding. Its objection goes in the brief.</p>
    </Part>
    <Part title="No AI key? The agents still run." className="by-hand">
      <HandPointingIcon size={44} weight="duotone" />
      <p>Fixed steps stand in for the model. You can also choose every question by hand.</p>
      <WatchButton className="pill small">Watch a round</WatchButton>
    </Part>
    <Part title="Bring your own records." className="bring">
      <PlugsConnectedIcon size={44} weight="duotone" />
      <p>Drop in a CSV and download a finished site that answers in levels.</p>
      <ViewLink to="kit" className="pill small">Make a partner site <ArrowRightIcon size={16} weight="bold" /></ViewLink>
    </Part>
  </div>
);
