import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
import { serveMcp } from "@faint-signal/mcp";
import { deskMcp } from "./desk-mcp.ts";
import type { DeskReply } from "./desk.ts";
import { answerRequest } from "./desk.ts";
import type { PartnerFile } from "./partner.ts";
import type { Row } from "./rows.ts";
import { parseCsv } from "./rows.ts";

type Request = IncomingMessage & { body?: unknown };

const LARGEST_BODY = 2048;

const readBody = async (request: Request): Promise<unknown> => {
  if (request.body !== undefined) return typeof request.body === "string" ? JSON.parse(request.body) : request.body;
  let text = "";
  for await (const part of request) {
    text += part;
    if (text.length > LARGEST_BODY) throw new Error("Too long");
  }
  return JSON.parse(text);
};

const readRows = (folder: string) => async (caseRef: string): Promise<Row[]> => {
  const open = (name: string): Promise<string> => readFile(join(folder, `${name}.csv`), "utf8");
  return parseCsv(await open(caseRef).catch(() => open("records")));
};

type KeyReader = () => string | undefined;

const fromSecret: KeyReader = () => process.env.SIGNING_JWK;
const NO_KEY: DeskReply = { status: 503, body: { ok: false, reason: "This desk has no signing key yet. Set SIGNING_JWK." } };
const UNREADABLE: DeskReply = { status: 500, body: { ok: false, reason: "The desk could not read its own records." } };

const openDesk = (root: string, privateKey: KeyReader) => {
  const folder = join(root, "private");
  const partner = readFile(join(folder, "partner.json"), "utf8").then((text) => JSON.parse(text) as PartnerFile);
  const reply = async (body: unknown): Promise<DeskReply> => {
    const key = privateKey();
    if (!key) return NO_KEY;
    try {
      return await answerRequest(body, { partner: await partner, privateKey: JSON.parse(key), loadRows: readRows(folder) });
    } catch (error) {
      console.error("The desk could not answer", error);
      return UNREADABLE;
    }
  };
  return { partner, reply };
};

export const createHandler = (root: string, privateKey: KeyReader = fromSecret) => {
  const desk = openDesk(root, privateKey);
  return async (request: Request, response: ServerResponse): Promise<void> => {
    const send = ({ status, body }: DeskReply): void => {
      response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" });
      response.end(JSON.stringify(body));
    };
    if (request.method !== "POST") return send({ status: 405, body: { ok: false, reason: "Send the question with POST." } });
    return send(await desk.reply(await readBody(request).catch(() => null)));
  };
};

export const createMcpDesk = (root: string, privateKey: KeyReader = fromSecret) => {
  const desk = openDesk(root, privateKey);
  return serveMcp(async () => deskMcp(await desk.partner, (question, caseRef) => desk.reply({ question, caseRef })));
};
