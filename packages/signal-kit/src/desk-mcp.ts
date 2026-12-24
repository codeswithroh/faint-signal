import { describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import { McpServer, levelShape, receiptShape, refused, told, z } from "@faint-signal/mcp";
import type { DeskReply } from "./desk.ts";
import type { PartnerFile } from "./partner.ts";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

export const deskMcp = (partner: PartnerFile, answer: (question: string, caseRef: string) => Promise<DeskReply>): McpServer => {
  const server = new McpServer(
    { name: partner.network, title: partner.name, version: "1.0.0" },
    { instructions: `${partner.name} answers ${partner.questions.length} fixed questions about its last full week, each with a level from 0 to 3. It never shares counts, records or anything about a person.${partner.simulated ? " The organisation and its records are simulated." : ""}` },
  );
  const questions = partner.questions.map((id) => ({ id, ask: describeQuestion(id).ask }));

  server.registerTool(
    "list_questions",
    {
      title: "List the questions",
      description: `The only questions ${partner.name} answers.`,
      inputSchema: z.object({}),
      outputSchema: z.object({ questions: z.array(z.object({ id: z.string(), ask: z.string() })) }),
      annotations: READ_ONLY,
    },
    async () => told(questions.map(({ id, ask }) => `${id}: ${ask}`).join("\n"), { questions }),
  );

  server.registerTool(
    "ask_level",
    {
      title: "Ask for a level",
      description: "Ask one listed question. Returns a level from 0 (usual) to 3 (far above usual), or no level when there are too few cases, with a signature. Keep the whole receipt: the officer's desk needs it to check the level.",
      inputSchema: z.object({
        question: z.enum(partner.questions as [string, ...string[]]),
        caseRef: z.string().regex(/^[a-z0-9-]{1,40}$/).default(partner.caseRef).describe("The case this question belongs to. Use the same one for every organisation."),
      }),
      outputSchema: z.object({ level: levelShape, meaning: z.string(), receipt: receiptShape }),
      annotations: READ_ONLY,
    },
    async ({ question, caseRef }) => {
      const { body } = await answer(question, caseRef);
      if (!body.ok) return refused(body.reason);
      const { level, weekEnding } = body.receipt;
      const meaning = meaningOf(level);
      return told(`${describeQuestion(question).short}: ${levelText(level)}, ${meaning}. Week ending ${weekEnding}.\n\n${JSON.stringify(body.receipt)}`, { level, meaning, receipt: body.receipt });
    },
  );
  return server;
};
