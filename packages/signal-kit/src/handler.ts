import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join } from "node:path";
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

export const createHandler = (root: string, privateKey: () => string | undefined = () => process.env.SIGNING_JWK) => {
  const folder = join(root, "private");
  const partner = readFile(join(folder, "partner.json"), "utf8").then((text) => JSON.parse(text) as PartnerFile);

  return async (request: Request, response: ServerResponse): Promise<void> => {
    const send = (status: number, body: object): void => {
      response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      response.end(JSON.stringify(body));
    };
    if (request.method !== "POST") return send(405, { ok: false, reason: "Send the question with POST." });
    const key = privateKey();
    if (!key) return send(503, { ok: false, reason: "This desk has no signing key yet. Set SIGNING_JWK." });
    const body = await readBody(request).catch(() => null);
    try {
      const reply = await answerRequest(body, { partner: await partner, privateKey: JSON.parse(key), loadRows: readRows(folder) });
      return send(reply.status, reply.body);
    } catch (error) {
      console.error("The desk could not answer", error);
      return send(500, { ok: false, reason: "The desk could not read its own records." });
    }
  };
};
