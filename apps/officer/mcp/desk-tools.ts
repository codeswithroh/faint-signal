import type { Answers, PartnerId, Receipt } from "@faint-signal/core";
import { CAUSES, CAUSE_TEXT, DECISION, DRILLS, PARTNERS, Reasoner, describeQuestion, levelText, objectionFrom, questionsFor, verifyReceipt } from "@faint-signal/core";
import tables from "@faint-signal/core/tables.json" with { type: "json" };
import { McpServer, receiptShape, refused, told, z } from "@faint-signal/mcp";

export interface Contact {
  id: PartnerId;
  name: string;
  kind: string;
  site: string;
  publicKey: JsonWebKey;
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
const INSTRUCTIONS = `This desk helps a public health officer work out what connects four small things in one week. It never contacts anyone.
1. Call list_organisations. Connect to each organisation's own MCP server and keep one caseRef for the whole case.
2. Call plan_round. Ask each organisation its suggested question with ask_level, and keep the whole receipts.
3. Call weigh_answers with every receipt so far. The desk checks the signatures and does the sums. Report its numbers and never your own.
4. Repeat until next is "brief", for ${DECISION.maxRounds} rounds at most.
Say what is worth checking. Never declare an outbreak. The town and its organisations are simulated.`;

const reasoner = new Reasoner(tables);
const percent = (value: number): number => Math.round(value * 100);
const receipts = z.array(receiptShape).max(24).describe("Every receipt from this case so far, exactly as ask_level returned it.");
const ownKeys = z
  .partialRecord(z.enum(PARTNERS), z.object({ kty: z.literal("EC"), crv: z.literal("P-256"), x: z.string().max(60), y: z.string().max(60) }).loose())
  .default({})
  .describe("Only for organisations of your own: the publicKey from each site's partner.json. Leave it out for Tarrow.");

const answersFrom = (checked: readonly Receipt[]): Answers => Object.fromEntries(checked.map(({ question, level }) => [question, level]));

const problemWith = async (all: readonly Receipt[], keyOf: (id: PartnerId) => JsonWebKey): Promise<string | null> => {
  if (new Set(all.map(({ caseRef, weekEnding }) => `${caseRef} ${weekEnding}`)).size > 1) return "These receipts come from different cases or different weeks.";
  if (new Set(all.map(({ question }) => question)).size < all.length) return "The same question appears twice.";
  for (const receipt of all) {
    if (!questionsFor(receipt.partner).some(({ id }) => id === receipt.question)) return `${receipt.question} is not a question for the ${receipt.partner} desk.`;
    if (!(await verifyReceipt(receipt, keyOf(receipt.partner)))) return `The signature on ${receipt.question} is not genuine, so nothing was weighed.`;
  }
  return null;
};

const nextQuestions = (answers: Answers) =>
  reasoner.nextRound(answers).map(({ question, bits }) => ({ organisation: question.partner, question: question.id, ask: question.ask, bits: Number(bits.toFixed(3)) }));

const finding = (answers: Answers) => {
  const belief = reasoner.belief(answers);
  const { cause, probability } = reasoner.leading(answers);
  const settled = probability >= DECISION.confident;
  const next = settled || !reasoner.nextRound(answers).length ? "brief" : "ask again";
  return {
    leading: CAUSE_TEXT[cause].name,
    percent: percent(probability),
    zone: reasoner.zone(answers),
    settled,
    next,
    causes: CAUSES.map((id) => ({ cause: CAUSE_TEXT[id].name, percent: percent(belief[id]) })),
    objection: objectionFrom({ dissent: reasoner.dissent(answers), flips: reasoner.flips(answers) }),
    without: reasoner.withoutEach(answers).map(({ partner, cause: left, probability: chance, holds }) => ({ organisation: partner, leading: CAUSE_TEXT[left].name, percent: percent(chance), holds })),
    checkFirst: reasoner.suspect(answers)?.partner ?? null,
    sample: CAUSE_TEXT[cause].sample,
  };
};

export const officerMcp = (contacts: readonly Contact[]): McpServer => {
  const server = new McpServer({ name: "faint_signal", title: "Faint Signal", version: "1.0.0" }, { instructions: INSTRUCTIONS });
  const checked = async (all: readonly Receipt[], keys: Partial<Record<PartnerId, JsonWebKey>>) =>
    problemWith(all, (id) => keys[id] ?? contacts.find((contact) => contact.id === id)!.publicKey);

  server.registerTool(
    "list_organisations",
    {
      title: "List the organisations",
      description: "The four organisations, the address of each one's own MCP server, and the practice cases they hold records for.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        organisations: z.array(z.object({ id: z.enum(PARTNERS), name: z.string(), kind: z.string(), mcp: z.string(), questions: z.array(z.string()) })),
        cases: z.array(z.object({ caseRef: z.string(), title: z.string(), opening: z.string() })),
      }),
      annotations: READ_ONLY,
    },
    async () => {
      const organisations = contacts.map(({ id, name, kind, site }) => ({ id, name, kind, mcp: `${site}/api/mcp`, questions: questionsFor(id).map((question) => question.id) }));
      const cases = DRILLS.map(({ id, title, opening }) => ({ caseRef: id, title, opening }));
      return told(JSON.stringify({ organisations, cases }), { organisations, cases });
    },
  );

  server.registerTool(
    "plan_round",
    {
      title: "Plan a round",
      description: "Work out which question from each organisation should narrow the causes most, given the receipts so far.",
      inputSchema: z.object({ receipts: receipts.default([]), publicKeys: ownKeys }),
      outputSchema: z.object({ round: z.array(z.object({ organisation: z.enum(PARTNERS), question: z.string(), ask: z.string(), bits: z.number() })) }),
      annotations: READ_ONLY,
    },
    async (input) => {
      const problem = await checked(input.receipts, input.publicKeys);
      if (problem) return refused(problem);
      const round = nextQuestions(answersFrom(input.receipts));
      return told(round.length ? round.map(({ organisation, question }) => `${organisation}: ${question}`).join("\n") : "No remaining question is worth asking.", { round });
    },
  );

  server.registerTool(
    "weigh_answers",
    {
      title: "Weigh the answers",
      description: "Check every signature, then work out how likely each of the four causes is. Refuses the whole set if one receipt is not genuine.",
      inputSchema: z.object({ receipts: receipts.min(1), publicKeys: ownKeys }),
      outputSchema: z.object({
        leading: z.string(),
        percent: z.number(),
        zone: z.enum(["north", "south"]).nullable(),
        settled: z.boolean(),
        next: z.enum(["ask again", "brief"]),
        causes: z.array(z.object({ cause: z.string(), percent: z.number() })),
        objection: z.string(),
        without: z.array(z.object({ organisation: z.enum(PARTNERS), leading: z.string(), percent: z.number(), holds: z.boolean() })).describe("What would lead if that organisation's answers were left out."),
        checkFirst: z.enum(PARTNERS).nullable().describe("An organisation whose answers look broken, if there is one. Ring them before acting."),
        sample: z.string(),
      }),
      annotations: READ_ONLY,
    },
    async (input) => {
      const problem = await checked(input.receipts, input.publicKeys);
      if (problem) return refused(problem);
      const found = finding(answersFrom(input.receipts));
      const read = input.receipts.map(({ question, level }) => `${describeQuestion(question).short}: ${levelText(level)}`).join("\n");
      const place = found.zone ? ` in the ${found.zone} zone` : "";
      return told(`${read}\n\n${found.leading} leads at ${found.percent}%${place}. Next: ${found.next}.\nStrongest objection: ${found.objection}${found.checkFirst ? `\nThe ${found.checkFirst} answers look broken. Ring them before acting.` : ""}`, found);
    },
  );
  return server;
};
