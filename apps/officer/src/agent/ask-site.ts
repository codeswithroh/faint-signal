import type { Receipt } from "@faint-signal/core";
import { openBridge } from "./runtime.ts";

export interface DeskResult {
  ok: boolean;
  reason?: string;
  sly_data?: Record<string, Receipt>;
}

export const askSite = async (origin: string, name: string, question: string, caseRef: string): Promise<DeskResult> => {
  const bridge = await openBridge(origin, name);
  try {
    return (await bridge.request("execute", { name: "answer_question", args: { question }, requestId: crypto.randomUUID(), slyData: { case_ref: caseRef } })) as DeskResult;
  } finally {
    bridge.dispose();
  }
};
