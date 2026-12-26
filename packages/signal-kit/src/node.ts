import { execFile } from "node:child_process";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";
import type { SiteFiles } from "./files.ts";
import { publicFiles } from "./files.ts";
import type { PartnerFile } from "./partner.ts";

export { SIGNING_KEY_FILE, createHandler, createMcpDesk } from "./handler.ts";

const run = promisify(execFile);
const KIT = fileURLToPath(new URL("../", import.meta.url));
const SPONSOR = fileURLToPath(new URL("../../../vendor/agentify-website/", import.meta.url));

export const writeFiles = async (folder: string, files: SiteFiles, encoding: BufferEncoding = "utf8"): Promise<void> => {
  for (const [name, text] of Object.entries(files)) {
    const path = join(folder, name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, text, encoding);
  }
};

export const bundle = (entries: Record<string, string>, outdir: string, platform: "browser" | "node" = "browser") =>
  build({
    entryPoints: entries,
    outdir,
    bundle: true,
    format: "esm",
    target: platform === "node" ? "node22" : "es2022",
    platform,
    minify: true,
    legalComments: "none",
    outExtension: { ".js": platform === "node" ? ".mjs" : ".js" },
    jsx: "automatic",
    loader: { ".woff2": "file" },
    assetNames: "fonts/[name]",
    define: { "process.env.NODE_ENV": '"production"' },
  });

export const buildNetwork = async (folder: string, network: string): Promise<void> => {
  const script = join(SPONSOR, "scripts/build_network.mjs");
  const { stdout } = await run("node", [script, join(folder, `${network}.hocon`), "--manifest", join(folder, "agent-manifest.json")]).catch(
    (error: { stdout?: string; stderr?: string }) => {
      throw new Error(`The network did not build.\n${error.stdout ?? ""}${error.stderr ?? ""}`);
    },
  );
  const warnings = stdout.split("\n").filter((line) => /warn/i.test(line));
  if (warnings.length) console.warn(`${network}:\n${warnings.join("\n")}`);
};

export const copyRuntime = (folder: string): Promise<void> => cp(join(SPONSOR, "runtime"), join(folder, "runtime"), { recursive: true });

export const buildPublicFolder = async (partner: PartnerFile, folder: string): Promise<void> => {
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  const site = (name: string): string => join(KIT, "site", name);
  await Promise.all([
    copyRuntime(folder),
    cp(site("static"), folder, { recursive: true }),
    cp(site(`art/${partner.partner}.webp`), join(folder, "art.webp")),
    writeFiles(folder, publicFiles(partner)),
    bundle({ site: site("site.tsx"), "site-actions": site("site-actions.ts"), "bridge/bridge-actions": site("bridge-actions.ts") }, folder),
  ]);
  await buildNetwork(folder, partner.network);
};

const HANDLERS = { answer: "site/handler.ts", mcp: "site/mcp-handler.ts" } as const;

export type HandlerName = keyof typeof HANDLERS;

export const HANDLER_NAMES = Object.keys(HANDLERS) as HandlerName[];

export const buildHandler = (outdir: string, handler: HandlerName, name: string = handler): Promise<unknown> => bundle({ [name]: join(KIT, HANDLERS[handler]) }, outdir, "node");

export const FUNCTION_CONFIG = JSON.stringify({ runtime: "nodejs22.x", handler: "index.mjs", launcherType: "Nodejs", shouldAddHelpers: false });
