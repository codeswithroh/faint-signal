import { cp, rm } from "node:fs/promises";
import { join } from "node:path";
import { PARTNERS } from "@faint-signal/core";
import { buildOutputRoutes } from "@faint-signal/signal-kit";
import { FUNCTION_CONFIG, buildNetwork, bundle, copyRuntime, writeFiles } from "@faint-signal/signal-kit/node";
import { buildTemplate } from "@faint-signal/signal-kit/template";
import { build } from "vite";
import { NETWORK_NAME, officerFiles } from "../apps/officer/network/investigator.ts";
import type { Place } from "./town.ts";
import { ROOT, TOWN, partnerFile } from "./town.ts";

const place = (process.argv[2] ?? "live") as Place;
const root = join(ROOT, "apps/officer");
const dist = join(root, "dist");

process.env.VITE_PLACE = place;
await build({ root, configFile: join(root, "vite.config.ts"), logLevel: "warn" });
await copyRuntime(dist);
await writeFiles(dist, officerFiles(PARTNERS.map((id) => ({ file: partnerFile(id, place), origin: TOWN.partners[id][place] }))));
await Promise.all([
  buildNetwork(dist, NETWORK_NAME),
  ...PARTNERS.map(async (id) => writeFiles(join(dist, "kit"), { [`${id}.json`]: JSON.stringify(await buildTemplate(id, TOWN.officer[place])) })),
]);
if (place === "live") {
  const output = join(root, ".vercel/output");
  await rm(output, { recursive: true, force: true });
  await Promise.all([
    cp(dist, join(output, "static"), { recursive: true }),
    bundle({ index: join(ROOT, "scripts/officer-mcp.ts") }, join(output, "functions/api/mcp.func"), "node"),
    writeFiles(output, {
      "functions/api/mcp.func/.vc-config.json": FUNCTION_CONFIG,
      "config.json": JSON.stringify({ version: 3, routes: [...buildOutputRoutes(), { src: "^/(desk|evidence|break-in|kit)/?$", dest: "/index.html" }] }),
    }),
  ]);
}
console.log(`Built the officer's desk for ${place} use.`);
