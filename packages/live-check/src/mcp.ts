import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

interface Organisation {
  id: string;
  name: string;
  mcp: string;
}

interface Finding {
  leading: string;
  percent: number;
  next: string;
}

const OFFICER = process.argv[2] ?? "https://faint-signal.vercel.app";
const MOST_ROUNDS = 4;

const connect = async (url: string): Promise<Client> => {
  const client = new Client({ name: "faint-signal-check", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  return client;
};

const call = async <T>(client: Client, name: string, args: Record<string, unknown> = {}): Promise<T> => {
  const reply = await client.callTool({ name, arguments: args });
  if (reply.isError) throw new Error(`${name}: ${JSON.stringify(reply.content)}`);
  return reply.structuredContent as T;
};

const officer = await connect(`${OFFICER}/api/mcp`);
const { organisations, cases } = await call<{ organisations: Organisation[]; cases: { caseRef: string; title: string }[] }>(officer, "list_organisations");
const desks = Object.fromEntries(await Promise.all(organisations.map(async ({ id, mcp }) => [id, await connect(mcp)] as const)));

const workCase = async (caseRef: string): Promise<Finding> => {
  const receipts: unknown[] = [];
  for (let round = 1; round <= MOST_ROUNDS; round += 1) {
    const plan = await call<{ round: { organisation: string; question: string }[] }>(officer, "plan_round", { receipts });
    receipts.push(...(await Promise.all(plan.round.map(async ({ organisation, question }) => (await call<{ receipt: unknown }>(desks[organisation], "ask_level", { question, caseRef })).receipt))));
    const found = await call<Finding>(officer, "weigh_answers", { receipts });
    if (found.next === "brief") return found;
  }
  throw new Error(`${caseRef} never ended.`);
};

for (const { caseRef, title } of cases) {
  const { leading, percent } = await workCase(caseRef);
  console.log(`${title}: ${leading}, ${percent}%`);
}
await Promise.all([officer, ...Object.values(desks)].map((client) => client.close()));
