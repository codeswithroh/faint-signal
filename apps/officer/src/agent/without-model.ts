import { nextStep } from "./fixed-steps.ts";
import type { Message } from "./fixed-steps.ts";
import type { Engine } from "./runtime.ts";

const READING_TIME = 450;
const PLACEHOLDER_KEY = "demo";

interface ChatRequest {
  messages: Message[];
  tools?: { function: { name: string } }[];
  signal?: AbortSignal;
}

interface ChatClient {
  apiKey: string;
  chat(request: ChatRequest): Promise<object>;
}

let calls = 0;

const pause = (signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, READING_TIME);
    signal?.addEventListener("abort", () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
  });

const answer = async ({ messages, tools = [], signal }: ChatRequest): Promise<object> => {
  await pause(signal);
  const step = nextStep(messages, tools.map((tool) => tool.function.name));
  const toolCalls = (step.call ?? []).map(({ tool, args }) => ({ id: `step_${++calls}`, type: "function", function: { name: tool, arguments: JSON.stringify(args) } }));
  return { content: step.say ?? "", toolCalls, finishReason: toolCalls.length ? "tool_calls" : "stop", usage: null, model: "fixed-steps" };
};

const isKey = (key: string | undefined): boolean => !!key && key !== PLACEHOLDER_KEY;

export const hasModel = (engine: Engine): boolean => isKey(engine.byokKey);

export const workWithoutModel = (engine: Engine): void => {
  const client = Object.getPrototypeOf((engine as Engine & { top: { llm: ChatClient } }).top.llm) as ChatClient;
  const askModel = client.chat;
  client.chat = function chat(this: ChatClient, request) {
    return isKey(this.apiKey) ? askModel.call(this, request) : answer(request);
  };
  Object.defineProperty(engine, "mockLLM", { configurable: true, get: () => !hasModel(engine), set: () => undefined });
};
