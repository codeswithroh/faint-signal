import { mkdtemp } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PartnerId, Receipt } from "@faint-signal/core";
import { DRILLS, PARTNERS, createKeyPair, questionsFor } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import { completePartner, formatCsv, townRows } from "@faint-signal/signal-kit";
import { SIGNING_KEY_FILE, createMcpDesk, writeFiles } from "@faint-signal/signal-kit/node";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterAll, describe, expect, it } from "vitest";
import { officerMcp } from "../../../apps/officer/mcp/desk-tools.ts";
import { serveMcp } from "../src/index.ts";

const stops: (() => unknown)[] = [];
afterAll(() => Promise.all(stops.map((stop) => stop())));

const listen = async (handler: ReturnType<typeof serveMcp>): Promise<string> => {
  const server = createServer((request, response) => void handler(request, response));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  stops.push(() => server.close());
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};

const connectTo = async (url: string): Promise<Client> => {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  stops.push(() => client.close());
  return client;
};

const drill = DRILLS[0];

const openDesk = async (id: PartnerId) => {
  const { publicKey, privateKey } = await createKeyPair();
  const folder = await mkdtemp(join(tmpdir(), "desk-"));
  const partner = completePartner({ partner: id, name: `The ${id} desk`, kind: id, owns: "", accent: "#000", callers: [], officerUrl: "", caseRef: drill.id, simulated: true, publicKey });
  await writeFiles(folder, { "private/partner.json": JSON.stringify(partner), [`private/${SIGNING_KEY_FILE}`]: JSON.stringify(privateKey), "private/records.csv": formatCsv(townRows(drillRecords(drill.id), id, drill.endDate)) });
  const site = await listen(createMcpDesk(folder));
  return { contact: { id, name: partner.name, kind: id, site, publicKey }, client: await connectTo(site) };
};

const desks = await Promise.all(PARTNERS.map(openDesk));
const officer = await connectTo(await listen(serveMcp(() => officerMcp(desks.map(({ contact }) => contact)))));

const ask = async (id: PartnerId, question: string, caseRef: string = drill.id) => {
  const { client } = desks.find(({ contact }) => contact.id === id)!;
  return client.callTool({ name: "ask_level", arguments: { question, caseRef } });
};
const receiptOf = (reply: { structuredContent?: unknown }): Receipt => (reply.structuredContent as { receipt: Receipt }).receipt;
const weigh = (receipts: Receipt[]) => officer.callTool({ name: "weigh_answers", arguments: { receipts } });

describe("the MCP servers", () => {
  it("let a client work a whole case and reach the cause", async () => {
    const receipts: Receipt[] = [];
    let found: Record<string, unknown> = {};
    while (found.next !== "brief") {
      const plan = await officer.callTool({ name: "plan_round", arguments: { receipts } });
      const { round } = plan.structuredContent as { round: { organisation: PartnerId; question: string }[] };
      receipts.push(...(await Promise.all(round.map(async ({ organisation, question }) => receiptOf(await ask(organisation, question))))));
      found = (await weigh(receipts)).structuredContent as Record<string, unknown>;
    }
    expect(found).toMatchObject({ leading: "Drinking water", zone: "north", settled: true });
  });

  it("offer only a fixed list of questions", async () => {
    const { tools } = await desks[1].client.listTools();
    expect(tools.map(({ name }) => name)).toEqual(["list_questions", "ask_level"]);
    const listed = await desks[1].client.callTool({ name: "list_questions", arguments: {} });
    expect((listed.structuredContent as { questions: { id: string }[] }).questions.map(({ id }) => id)).toEqual(questionsFor("pharmacy").map(({ id }) => id));
    const refused = await ask("pharmacy", "the sales of each shop").catch((error: Error) => ({ isError: true, message: error.message }));
    expect(refused.isError).toBe(true);
  });

  it("refuse a changed level, a mixed case and a repeated question", async () => {
    const [remedies, visits] = [receiptOf(await ask("pharmacy", "pharmacy.remedies.north")), receiptOf(await ask("clinic", "clinic.visits.north", "drill-2"))];
    const changed = { ...remedies, level: remedies.level === 0 ? 3 : 0 } as Receipt;
    for (const receipts of [[changed], [remedies, visits], [remedies, remedies]]) expect((await weigh(receipts)).isError).toBe(true);
    expect((await weigh([remedies])).isError).toBeFalsy();
  });
});
