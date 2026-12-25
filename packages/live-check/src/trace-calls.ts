import type { Page } from "playwright-core";
import type { ModelCall } from "./model-bridge.ts";

interface ToolStart {
  kind: string;
  phase: string;
  tool: string;
  args?: object;
}

const agentFor = (tool: string): string => {
  if (tool === "website_challenge_finding") return "skeptic";
  return tool === "website_answer_question" ? "partner" : "investigator";
};

export const watchTools = async (page: Page): Promise<ModelCall[]> => {
  const calls: ModelCall[] = [];
  await page.exposeFunction("toolStarted", ({ tool, args = {} }: ToolStart) =>
    void calls.push({ agent: agentFor(tool), tools: [], asked: [`${tool} ${JSON.stringify(args)}`], said: "", seconds: 0, status: 200 }));
  await page.evaluate(() => {
    const { __nsweb, toolStarted } = window as unknown as { __nsweb: { trace: EventTarget }; toolStarted(event: ToolStart): void };
    __nsweb.trace.addEventListener("event", (event) => {
      const { kind, phase, tool, args } = (event as CustomEvent<ToolStart>).detail;
      if (kind === "tool" && phase === "start") toolStarted({ kind, phase, tool, args });
    });
  });
  return calls;
};
