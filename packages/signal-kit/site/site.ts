import { loadPartner } from "./answer-action.ts";

const start = async (): Promise<void> => {
  const partner = await loadPartner();
  document.title = partner.name;
  const base = new URL("./", import.meta.url).href;
  const runtime = new URL("runtime/index.js", base).href;
  const { boot } = await import(runtime);
  await boot("#agent-app", { originUrl: base, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href });
};

void start();
