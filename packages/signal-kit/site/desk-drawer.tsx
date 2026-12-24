import { XIcon } from "@phosphor-icons/react";
import { memo, useEffect, useState } from "react";

const SLOTS = { __html: '<div data-ns-slot="header"></div><div data-ns-slot="settings"></div><div data-ns-slot="chat"></div><details class="agents"><summary>Who is working</summary><div data-ns-slot="agents"></div></details>' };
const RuntimeSlots = memo(() => <div id="agent-app" dangerouslySetInnerHTML={SLOTS} />);

const startRuntime = async (): Promise<void> => {
  const base = new URL("./", import.meta.url).href;
  const { boot } = await import(new URL("runtime/index.js", base).href);
  await boot("#agent-app", { originUrl: base, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href });
};

let started = false;

export const DeskDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (started) return;
    started = true;
    startRuntime().catch(() => setBroken(true));
  }, []);
  return (
    <aside id="assistant" className="drawer" data-open={open} inert={!open} aria-label="The desk's agent">
      <header className="drawer-top"><h2>The desk’s agent</h2><button type="button" className="round" aria-label="Close" onClick={onClose}><XIcon size={18} weight="bold" /></button></header>
      {broken && <p className="drawer-note">The agent could not load. The questions on the page still work.</p>}
      <RuntimeSlots />
    </aside>
  );
};
