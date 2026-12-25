import { XIcon } from "@phosphor-icons/react";
import { memo, useEffect, useState } from "react";
import { describeQuestion } from "@faint-signal/core";
import type { KeyedEngine } from "@faint-signal/look/agent/client";
import { hasModel, prepareAgents, sayInChat } from "@faint-signal/look/agent/client";
import { FixedStepsNote } from "@faint-signal/look/agent/fixed-steps-note";
import { answerQuestion, readTurn } from "@faint-signal/look/agent/steps";
import type { PartnerFile } from "../src/partner.ts";

const SLOTS = { __html: '<div data-ns-slot="header"></div><div data-ns-slot="settings"></div><div data-ns-slot="chat"></div><details class="agents"><summary>Who is working</summary><div data-ns-slot="agents"></div></details>' };
const RuntimeSlots = memo(() => <div id="agent-app" dangerouslySetInnerHTML={SLOTS} />);

const welcomeTo = ({ name }: PartnerFile): string => `This is the desk at ${name}. Ask how unusual this week is, and you get a level from 0 to 3.`;

const startRuntime = async (partner: PartnerFile): Promise<boolean> => {
  const base = new URL("./", import.meta.url).href;
  const { boot } = await import(new URL("runtime/index.js", base).href);
  const { engine }: { engine: KeyedEngine } = await boot("#agent-app", { originUrl: base, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href });
  prepareAgents(engine, welcomeTo(partner), (messages, tools) => answerQuestion(readTurn(messages, tools), partner.questions));
  return !hasModel(engine);
};

let booted = false;

export const DeskDrawer = ({ partner, open, onClose }: { partner: PartnerFile; open: boolean; onClose: () => void }) => {
  const [broken, setBroken] = useState(false);
  const [fixedSteps, setFixedSteps] = useState(false);
  const [started, setStarted] = useState(false);
  const { ask } = describeQuestion(partner.questions[0]);
  const begin = (): void => {
    setStarted(true);
    sayInChat(ask);
  };
  useEffect(() => {
    if (booted) return;
    booted = true;
    startRuntime(partner).then(setFixedSteps, () => setBroken(true));
  }, [partner]);
  return (
    <aside id="assistant" className="drawer" data-open={open} inert={!open} aria-label="The desk's agent">
      <header className="drawer-top"><h2>The desk’s agent</h2><button type="button" className="round" aria-label="Close" onClick={onClose}><XIcon size={18} weight="bold" /></button></header>
      {broken && <p className="drawer-note">The agent could not load. The questions on the page still work.</p>}
      {fixedSteps && <FixedStepsNote real="The answer and its signature are real." started={started} label="Ask one question" hint={ask} onStart={begin} />}
      <RuntimeSlots />
    </aside>
  );
};
