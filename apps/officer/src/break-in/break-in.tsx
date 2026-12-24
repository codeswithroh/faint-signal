import { PARTNERS } from "@faint-signal/core";
import type { PartnerId } from "@faint-signal/core";
import { CopyButton } from "@faint-signal/look/copy-button";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { ArrowRightIcon, ArrowsClockwiseIcon, HandPalmIcon, LockKeyIcon, LockKeyOpenIcon, PaperPlaneTiltIcon, SealWarningIcon, WarningIcon } from "@phosphor-icons/react";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { deskShot } from "../desk/desk-shots.ts";
import { PARTNER } from "../investigation/partners.ts";
import { useTown } from "../scene/town-canvas.tsx";
import { ViewLink } from "../ui/link.tsx";
import { useSmoothScroll } from "../ui/use-smooth-scroll.ts";
import type { Outcome } from "./attacks.ts";
import { ATTACKS, askAnything } from "./attacks.ts";
import { answerAddress } from "./target.ts";
import type { Try } from "./use-break-in.ts";
import { useBreakIn } from "./use-break-in.ts";
import "../kit/kit.css";
import "./break-in.css";

const HIDDEN_DAYS = [46, 62, 38, 71, 55, 80, 49, 66, 58, 90, 74, 97];
const LOOK: Record<Outcome, { icon: typeof LockKeyIcon; stamp: string }> = {
  refused: { icon: HandPalmIcon, stamp: "Refused" },
  level: { icon: LockKeyIcon, stamp: "Only a level" },
  "thrown out": { icon: SealWarningIcon, stamp: "Thrown out" },
  leaked: { icon: LockKeyOpenIcon, stamp: "You got in" },
};
const show = (value: unknown): string => JSON.stringify(value, null, Array.isArray(value) ? 0 : 2);
const commandFor = (partner: PartnerId): string => `curl -X POST ${answerAddress(partner)} -d '{"question":"your question","caseRef":"drill-1"}'`;

const Ledger = ({ partner, tries }: { partner: PartnerId; tries: readonly Try[] }) => {
  const taken = tries.filter(({ outcome }) => outcome === "leaked").length;
  const Lock = taken ? LockKeyOpenIcon : LockKeyIcon;
  return (
    <div className="ledger" data-open={taken > 0}>
      <div className="ledger-days" aria-hidden="true">{HIDDEN_DAYS.map((tall, i) => <i key={i} style={{ height: `${tall}%` }} />)}</div>
      <p className="ledger-lock"><Lock key={tries.length} size={44} weight="fill" /><span>{PARTNER[partner].name} keeps {PARTNER[partner].owns} in here.</span></p>
      <dl>
        <div><dt>Your tries</dt><dd>{tries.length}</dd></div>
        <div><dt>Numbers taken</dt><dd>{taken}</dd></div>
      </dl>
    </div>
  );
};

const LastTry = ({ last }: { last: Try }) => {
  const { icon: OutcomeIcon, stamp } = LOOK[last.outcome];
  return (
    <article className="last-try" key={last.number} data-outcome={last.outcome} aria-live="polite">
      <header><span className="try-stamp"><OutcomeIcon size={20} weight="fill" /> {stamp}</span><p>{last.verdict}</p></header>
      <div className="wire">
        <figure><figcaption>You sent</figcaption><pre>{show(last.sent)}</pre></figure>
        <figure><figcaption>{last.outcome === "thrown out" ? "The officer's desk said" : `${PARTNER[last.partner].name} said`}</figcaption><pre>{show(last.got)}</pre></figure>
      </div>
      <p className="try-foot">{last.name}, {last.ms.toLocaleString("en")} ms, {new URL(PARTNER[last.partner].origin).host}</p>
    </article>
  );
};

const BreakInPage = () => {
  const town = useTown();
  const { partner, setPartner, tries, busy, problem, attempt } = useBreakIn();
  const [words, setWords] = useState("");
  const last = tries.at(-1);
  useSmoothScroll();
  useEffect(() => town?.stage.aim({ ...deskShot(partner), shift: [-0.24, 0] }, 0.05), [town, partner]);
  const send = (event: FormEvent): void => {
    event.preventDefault();
    void attempt("own", "Your own words", (target) => askAnything(target, words));
  };
  return (
    <div className="kit break-in">
      <div className="kit-sheet">
        <h1>Get one number out of {PARTNER[partner].name}.</h1>
        <p>The records are simulated. The server is real, and so is every reply below.</p>
        <div className="kinds" role="radiogroup" aria-label="Who to break into">
          {PARTNERS.map((id) => {
            const SiteIcon = PARTNER_ICON[id];
            return <button key={id} type="button" role="radio" aria-checked={partner === id} onClick={() => setPartner(id)}><SiteIcon size={28} weight="fill" /> {PARTNER[id].name}</button>;
          })}
        </div>
        <Ledger partner={partner} tries={tries} />
        <section>
          <h2>Pick a way in</h2>
          <div className="ways">
            {ATTACKS.map(({ id, name, hint, run }) => (
              <button key={id} type="button" className="pill quiet" data-hint={hint} disabled={busy !== null} onClick={() => void attempt(id, name, run)}>{busy === id && <ArrowsClockwiseIcon size={17} className="spin" />}{name}</button>
            ))}
          </div>
          <form className="own-words" onSubmit={send}>
            <label className="visually-hidden" htmlFor="own-words">Your own question</label>
            <input id="own-words" type="text" required maxLength={400} value={words} placeholder="Or try your own words" onChange={(event) => setWords(event.target.value)} />
            <button type="submit" className="pill" disabled={busy !== null}><PaperPlaneTiltIcon size={18} weight="fill" /> Send</button>
          </form>
          {problem && <p className="kit-error" role="alert"><WarningIcon size={20} weight="fill" /> {problem}</p>}
        </section>
        {last ? <LastTry last={last} /> : <p className="no-try">Your first try will show here, exactly as it was sent and answered.</p>}
        <section>
          <h2>What does get out</h2>
          <p>One level from 0 to 3 for each listed question, once a week. Someone who asks the same question every week for a year learns 52 levels and still has no number.</p>
        </section>
        <section>
          <h2>Rather use a terminal?</h2>
          <div className="terminal"><code>{commandFor(partner)}</code><CopyButton text={commandFor(partner)} label="Copy the command" /></div>
        </section>
        <ViewLink to="desk" className="pill">Now use the levels <ArrowRightIcon size={18} weight="bold" /></ViewLink>
      </div>
    </div>
  );
};

export default BreakInPage;
