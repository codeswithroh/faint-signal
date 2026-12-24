const OPEN = { "Access-Control-Allow-Origin": "*" };
const SANDBOX = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";

export interface HeaderRule {
  source: string;
  headers: Record<string, string>;
}

export const HEADER_RULES: readonly HeaderRule[] = [
  { source: "/(.*)", headers: { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" } },
  { source: "/(agent-manifest|partner|links|agent-mcp|.*\\.network)\\.json", headers: OPEN },
  { source: "/\\.well-known/(.*)", headers: OPEN },
  { source: "/runtime/sandbox-worker\\.js", headers: { "Content-Security-Policy": SANDBOX } },
];

export const headersFor = (path: string): Record<string, string> =>
  Object.assign({}, ...HEADER_RULES.filter((rule) => new RegExp(`^${rule.source}$`).test(path)).map((rule) => rule.headers));

export const vercelHeaders = (): object[] =>
  HEADER_RULES.map((rule) => ({ source: rule.source, headers: Object.entries(rule.headers).map(([key, value]) => ({ key, value })) }));

export const buildOutputRoutes = (): object[] => [
  ...HEADER_RULES.map((rule) => ({ src: `^${rule.source}$`, headers: rule.headers, continue: true })),
  { handle: "filesystem" },
];
