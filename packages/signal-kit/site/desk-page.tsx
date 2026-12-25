import { CopyButton } from "@faint-signal/look/copy-button";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { ArrowUpRightIcon, ChatCircleTextIcon, PlugsConnectedIcon } from "@phosphor-icons/react";
import { useKeptOpen } from "@faint-signal/look/use-kept-open";
import type { PartnerFile } from "../src/partner.ts";
import { DeskDrawer } from "./desk-drawer.tsx";
import { QuestionBoard } from "./question-board.tsx";
import { WhatLeft } from "./what-left.tsx";
import { useDeskAnswers } from "./use-desk-answers.ts";

const MCP_ADDRESS = `${window.location.origin}/api/mcp`;

export const Desk = ({ partner }: { partner: PartnerFile }) => {
  const [talking, setTalking] = useKeptOpen();
  const desk = useDeskAnswers(partner);
  const DeskIcon = PARTNER_ICON[partner.partner];
  return (
    <>
      <header className="site-top">
        <span className="site-name"><i><DeskIcon size={20} weight="fill" /></i>{partner.name}</span>
        {partner.simulated && <span className="simulated" data-hint="This organisation and its records are made up for the Faint Signal demonstration" data-hint-side="below">Simulated organisation</span>}
        <button type="button" className="pill" aria-expanded={talking} aria-controls="assistant" onClick={() => setTalking(true)}><ChatCircleTextIcon size={19} weight="bold" /> Ask the desk</button>
      </header>
      <main>
        <section className="site-hero">
          <img src="./art.webp" alt="" />
          <div>
            <h1>We can say how unusual this week is.</h1>
            <p>{partner.name} holds {partner.owns}. This desk reads them in private and answers {partner.questions.length} fixed questions with a level from 0 to 3.</p>
          </div>
        </section>
        <QuestionBoard desk={desk} partner={partner} />
        <WhatLeft desk={desk} partner={partner} />
      </main>
      <footer className="site-foot">
        <a href={partner.officerUrl} className="site-brand" data-hint="Open the officer’s desk"><img src="./faint-signal.svg" alt="Faint Signal" width={150} height={33} /></a>
        <p>{partner.simulated ? `${partner.name} does not exist. Its records are simulated so that anyone can test this desk.` : "A level is a hint about this week. It is not a diagnosis."}</p>
        <div className="mcp-line"><PlugsConnectedIcon size={22} weight="fill" /><span><b>MCP server</b><code>{MCP_ADDRESS}</code></span><CopyButton text={MCP_ADDRESS} label="Copy the MCP address" /></div>
        <nav aria-label="Links">
          <a href={partner.officerUrl}>The officer who may call us <ArrowUpRightIcon size={15} weight="bold" /></a>
          <a href={`${partner.officerUrl}/kit`}>Make a desk like this <ArrowUpRightIcon size={15} weight="bold" /></a>
          <a href="./agent-manifest.json">Agent manifest <ArrowUpRightIcon size={15} weight="bold" /></a>
        </nav>
      </footer>
      <DeskDrawer partner={partner} open={talking} onClose={() => setTalking(false)} />
    </>
  );
};
