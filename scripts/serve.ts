import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, join, normalize } from "node:path";
import { PARTNERS } from "@faint-signal/core";
import { headersFor } from "@faint-signal/signal-kit";
import { createHandler, createMcpDesk } from "@faint-signal/signal-kit/node";
import { OFFICER_PAGES, functionFolder, staticFolder } from "./hosting.ts";
import { createOfficerMcp } from "./officer-mcp.ts";
import { TOWN } from "./town.ts";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png",
};

type Handler = (request: IncomingMessage, response: ServerResponse) => Promise<void>;

const findFile = async (folder: string, path: string): Promise<string | null> => {
  for (const name of [path, join(path, "index.html"), ...(OFFICER_PAGES.includes(path) ? ["index.html"] : [])]) {
    const file = join(folder, name);
    if ((await stat(file).catch(() => null))?.isFile()) return file;
  }
  return null;
};

const serve = (port: number, folder: string, functions: Record<string, Handler>): void => {
  createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname));
    if (functions[path]) return functions[path](request, response);
    const file = await findFile(folder, path);
    if (!file) return void response.writeHead(404).end("Not found");
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store", ...headersFor(path) });
    createReadStream(file).pipe(response);
  }).listen(port, "127.0.0.1");
};

const portOf = (address: string): number => Number(new URL(address).port);

const officerPort = Number(process.env.OFFICER_PORT ?? portOf(TOWN.officer.local));
serve(officerPort, staticFolder(), { "/api/mcp": createOfficerMcp("local") });
console.log(`Officer: http://localhost:${officerPort}`);
for (const id of PARTNERS) {
  const { local, name } = TOWN.partners[id];
  const desk = functionFolder("answer", id);
  serve(portOf(local), staticFolder(id), { "/api/answer": createHandler(desk), "/api/mcp": createMcpDesk(desk) });
  console.log(`${name}: ${local}`);
}
