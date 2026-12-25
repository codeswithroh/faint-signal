import type { Message, NextStep } from "./steps.ts";

const READING_TIME = 450;
const PLACEHOLDER_KEY = "demo";

interface ChatRequest {
  messages: Message[];
  tools?: { function: { name: string } }[];
  signal?: AbortSignal;
}

interface ToolCall {
  id: string;
  type: string;
  function: { name: string; arguments: string };
}

export interface Reply {
  content: string;
  toolCalls: ToolCall[];
  finishReason: string;
  usage: object | null;
  model: string;
}

interface ChatClient {
  apiKey: string;
  chat(request: ChatRequest): Promise<Reply>;
}

export interface KeyedEngine {
  byokKey: string;
}

let calls = 0;

const pause = (signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, READING_TIME);
    signal?.addEventListener("abort", () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
  });

const follow = async (nextStep: NextStep, { messages, tools = [], signal }: ChatRequest): Promise<Reply> => {
  await pause(signal);
  const step = nextStep(messages, tools.map((tool) => tool.function.name));
  const toolCalls = (step.call ?? []).map(({ tool, args }) => ({ id: `step_${++calls}`, type: "function", function: { name: tool, arguments: JSON.stringify(args) } }));
  return { content: step.say ?? "", toolCalls, finishReason: toolCalls.length ? "tool_calls" : "stop", usage: null, model: "fixed-steps" };
};

const isKey = (key: string | undefined): boolean => !!key && key !== PLACEHOLDER_KEY;

export const hasModel = (engine: KeyedEngine): boolean => isKey(engine.byokKey);

const greet = (welcome: string): void => {
  const settings = document.querySelector<HTMLDetailsElement>("#agent-app [data-ns-slot='settings'] details");
  if (settings) settings.open = false;
  const first = document.querySelector("#agent-app .ns-msgs > .bot");
  if (first) first.textContent = welcome;
};

export const prepareAgents = (engine: KeyedEngine, welcome: string, nextStep: NextStep, finish: (reply: Reply) => Reply = (reply) => reply): void => {
  const client = Object.getPrototypeOf((engine as KeyedEngine & { top: { llm: ChatClient } }).top.llm) as ChatClient;
  const askModel = client.chat;
  client.chat = async function chat(this: ChatClient, request) {
    return finish(await (isKey(this.apiKey) ? askModel.call(this, request) : follow(nextStep, request)));
  };
  Object.defineProperty(engine, "mockLLM", { configurable: true, get: () => !hasModel(engine), set: () => undefined });
  if (!hasModel(engine)) greet(welcome);
};

export const sayInChat = (text: string): void => {
  const input = document.querySelector<HTMLInputElement>("#agent-app #ns-input");
  if (!input) return;
  input.value = text;
  document.querySelector<HTMLButtonElement>("#agent-app #ns-send")?.click();
};
