import { ArrowsClockwiseIcon, CheckIcon, ChecksIcon, HandPalmIcon, WarningIcon, XIcon } from "@phosphor-icons/react";
import { memo, useEffect } from "react";
import { FixedStepsNote } from "@faint-signal/look/agent/fixed-steps-note";
import { partnerAt } from "../investigation/partners.ts";
import { caseFile } from "../session.ts";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { useAssistant } from "./assistant.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { outsideAt } from "../../outside/outside-sites.ts";
import { OutsideStamp, OutsideTerms } from "./outside-consent.tsx";
import { listedQuestion } from "./request-check.ts";
import "./assistant-drawer.css";

const SLOTS = { __html: '<div data-ns-slot="header"></div><div data-ns-slot="settings"></div><div data-ns-slot="chat"></div><details class="agents"><summary>Who is working</summary><div data-ns-slot="agents"></div></details>' };
const RuntimeSlots = memo(() => <div id="agent-app" dangerouslySetInnerHTML={SLOTS} />);

const ConsentCard = () => {
  const { consent, allowRound } = useAssistant();
  if (!consent) return null;
  const { item, answer } = consent;
  const partner = partnerAt(item.peerOrigin);
  const PartnerIcon = PARTNER_ICON[partner?.id ?? "water"];
  const question = listedQuestion(item);
  const outside = outsideAt(item.peerOrigin);
  const planned = caseFile.currentRound?.asks.length ?? 0;
  return (
    <section className={`consent${question || outside ? "" : " unlisted"}`} aria-label={`Ask ${item.peerLabel}?`}>
      <header><span className="stamp">{outside ? <OutsideStamp /> : <PartnerIcon size={22} weight="fill" />}</span><h3>Ask {item.peerLabel}?</h3></header>
      <blockquote>{question ? question.ask : item.requestText}</blockquote>
      {outside ? <OutsideTerms outside={outside} request={item.requestText ?? ""} /> : question ? (
        <dl><div><dt>Goes out</dt><dd>this question and the case number</dd></div><div><dt>Comes back</dt><dd>one level, 0 to 3, signed</dd></div></dl>
      ) : (
        <p className="warning"><WarningIcon size={18} weight="fill" /> This is not on the question list. The desk will refuse it, so declining saves a call.</p>
      )}
      <div className="consent-actions">
        <button type="button" data-d="allow" className="pill small" onClick={() => answer("allow")}><CheckIcon size={16} weight="bold" /> Allow</button>
        {question && planned > 1 && (
          <button type="button" data-d="round" className="pill small quiet" data-hint="Allows the other planned questions in this round too" onClick={() => { allowRound(); answer("allow"); }}><ChecksIcon size={16} weight="bold" /> Allow all {planned}</button>
        )}
        <button type="button" data-d="always" className="pill small quiet" data-hint={`Stops asking about ${item.peerLabel} until you reload`} onClick={() => answer("always")}>Always</button>
        <button type="button" data-d="decline" className="pill small quiet" onClick={() => answer("decline")}><HandPalmIcon size={16} weight="bold" /> Decline</button>
      </div>
    </section>
  );
};

export const AssistantDrawer = () => {
  const { open, close, mount, state, fixedSteps, begun, runRound } = useAssistant();
  useEffect(mount, [mount]);
  return (
    <>
      <aside id="assistant" className="drawer" data-open={open} inert={!open} aria-label="The investigator">
        <header className="drawer-top">
          <h2>The investigator</h2>
          <button type="button" className="round" aria-label="Close" onClick={close}><XIcon size={18} weight="bold" /></button>
        </header>
        {state === "waking" && <p className="drawer-note"><ArrowsClockwiseIcon size={18} className="spin" /> Loading the agents</p>}
        {state === "broken" && <p className="drawer-note"><WarningIcon size={18} /> The investigator could not load. You can still ask by hand on the desk.</p>}
        {fixedSteps && <FixedStepsNote real="The agents, the four sites and their signed answers are real." started={begun} label="Run a round" hint="Every organisation is asked one question, after you agree" onStart={runRound} />}
        <RuntimeSlots />
        <ConsentCard />
      </aside>
      <ConfirmDialog />
    </>
  );
};
