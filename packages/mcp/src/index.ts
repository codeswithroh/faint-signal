import type { IncomingMessage, ServerResponse } from "node:http";
import { toNodeHandler } from "@modelcontextprotocol/node";
import type { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "@modelcontextprotocol/server";

export { McpServer } from "@modelcontextprotocol/server";
export { z } from "zod";
export * from "./receipt-shape.ts";

const LARGEST_BODY = 64 * 1024;

const openToBrowsers = (request: IncomingMessage, response: ServerResponse): void => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", request.headers["access-control-request-headers"] ?? "Content-Type");
  response.setHeader("Access-Control-Max-Age", "86400");
  response.setHeader("Cache-Control", "no-store");
};

export const serveMcp = (build: () => McpServer | Promise<McpServer>) => {
  const answer = toNodeHandler(createMcpHandler(build, { maxRequestBodySize: LARGEST_BODY }));
  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    openToBrowsers(request, response);
    if (request.method === "OPTIONS") return void response.writeHead(204).end();
    await answer(request, response);
  };
};

export const told = <T extends object>(text: string, data: T) => ({ content: [{ type: "text" as const, text }], structuredContent: { ...data } });

export const refused = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });
