export interface TraceEvent {
  kind: string;
  phase: "start" | "update" | "end" | "note";
  status: "running" | "ok" | "error";
  tool?: string;
  peerOrigin?: string;
  network?: string;
  agent?: string;
  error?: string;
  resultPreview?: string;
}

export interface ConsentInfo {
  kind?: string;
  peerLabel: string;
  peerOrigin: string;
  requestText?: string;
}

export type ConsentAnswer = "allow" | "always" | "decline";

export interface ConfirmItem {
  action: string;
  origin: string;
  effect: string;
  description?: string;
  arguments: unknown;
}

export interface Engine {
  onConsent: (info: ConsentInfo) => Promise<ConsentAnswer>;
  onActionConfirm: (items: ConfirmItem[]) => Promise<boolean>;
  resetHistory(): void;
  byokKey: string;
  mockLLM?: boolean;
  publisherFundedLLM?: boolean;
}

export interface BridgeClient {
  connect(): Promise<void>;
  request(type: string, payload?: object): Promise<unknown>;
  dispose(): void;
}

interface RuntimeModule {
  boot(selector: string, options: { originUrl: string; sandboxWorkerUrl: string }): Promise<{ engine: Engine; trace: EventTarget }>;
}

interface TransportModule {
  ActionBridgeClient: new (url: string, brand?: string) => BridgeClient;
}

const fromSite = (path: string): string => new URL(path, document.baseURI).href;
const load = <T>(path: string): Promise<T> => import(/* @vite-ignore */ fromSite(path));

export const bootRuntime = async (selector: string) =>
  (await load<RuntimeModule>("runtime/index.js")).boot(selector, { originUrl: fromSite("./"), sandboxWorkerUrl: fromSite("runtime/sandbox-worker.js") });

export const openBridge = async (origin: string, label: string): Promise<BridgeClient> => {
  const { ActionBridgeClient } = await load<TransportModule>("runtime/action-transport.js");
  const client = new ActionBridgeClient(`${origin}/bridge/action-bridge.html`, label);
  await client.connect();
  return client;
};
