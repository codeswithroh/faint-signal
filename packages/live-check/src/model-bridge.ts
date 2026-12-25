import type { Page, Route } from "playwright-core";

const PAGE_MODEL_HOST = "https://api.otari.ai/**";
const OPEN = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const TRIES = 5;

export interface ModelAddress {
  url: string;
  token: string;
  model: string;
}

export interface ModelCall {
  agent: string;
  tools: string[];
  asked: string[];
  said: string;
  seconds: number;
  status: number;
}

interface ToolCall {
  id: string;
  function: { name: string; arguments: string };
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const send = async (address: ModelAddress, body: object): Promise<Response> => {
  for (let attempt = 1; ; attempt += 1) {
    const reply = await fetch(address.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${address.token}` },
      body: JSON.stringify(body),
    });
    if (reply.status !== 429 || attempt === TRIES) return reply;
    await pause(Math.min(60, Number(reply.headers.get("retry-after") ?? 15)) * 1000);
  }
};

const event = (delta: object, finish: string | null): string =>
  `data: ${JSON.stringify({ id: "live-check", object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;

const asStream = (message: { content?: string | null; tool_calls?: ToolCall[] }, finish: string): string =>
  [
    event({ role: "assistant", content: message.content ?? "", ...(message.tool_calls && { tool_calls: message.tool_calls.map((call, index) => ({ ...call, index })) }) }, null),
    event({}, finish),
    "data: [DONE]\n\n",
  ].join("");

const agentOf = (offered: string[]): string => {
  const tools = offered.filter((tool) => tool !== "render_cruse");
  if (tools.includes("website_answer_question")) return "partner";
  return tools.includes("website_challenge_finding") && tools.length === 1 ? "skeptic" : "investigator";
};

export const bridgeModel = async (page: Page, address: ModelAddress): Promise<ModelCall[]> => {
  const calls: ModelCall[] = [];
  const answer = async (route: Route): Promise<void> => {
    const request = route.request();
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: OPEN });
    if (!request.url().includes("chat/completions")) return route.fulfill({ status: 200, headers: OPEN, json: { data: [] } });
    const { messages, tools = [], tool_choice, temperature } = request.postDataJSON();
    const names = tools.map((tool: ToolCall) => tool.function.name);
    const begins = Date.now();
    const reply = await send(address, { model: address.model, messages, temperature, ...(tools.length && { tools, tool_choice }) });
    const text = await reply.text();
    const record = { agent: agentOf(names), tools: names, seconds: (Date.now() - begins) / 1000, status: reply.status };
    if (!reply.ok) {
      calls.push({ ...record, asked: [], said: text.slice(0, 400) });
      return route.fulfill({ status: reply.status, headers: OPEN, contentType: "application/json", body: text });
    }
    const [{ message, finish_reason }] = JSON.parse(text).choices;
    calls.push({ ...record, said: message.content ?? "", asked: (message.tool_calls ?? []).map((call: ToolCall) => `${call.function.name} ${call.function.arguments}`) });
    return route.fulfill({ status: 200, headers: { ...OPEN, "content-type": "text/event-stream" }, body: asStream(message, finish_reason) });
  };
  await page.route(PAGE_MODEL_HOST, (route) => answer(route).catch((error: Error) => route.abort().catch(() => console.log("Model call failed:", error.message))));
  return calls;
};
