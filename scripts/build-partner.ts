import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DRILLS } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import type { SiteFiles } from "@faint-signal/signal-kit";
import { buildOutputRoutes, formatCsv, townRows } from "@faint-signal/signal-kit";
import { buildHandler, buildPublicFolder, writeFiles } from "@faint-signal/signal-kit/node";
import type { Place } from "./town.ts";
import { ROOT, partnerBySite, partnerFile } from "./town.ts";

const [site, place = "live"] = process.argv.slice(2) as [string, Place?];
const id = partnerBySite(site);
const partner = partnerFile(id, place);
const output = join(ROOT, "sites", site, ".vercel/output");
const functionFolder = join(output, "functions/api/answer.func");

const privateRecords: SiteFiles = Object.fromEntries(
  DRILLS.map((drill) => [`${drill.id}.csv`, formatCsv(townRows(drillRecords(drill.id), id, drill.endDate))]),
);

await rm(output, { recursive: true, force: true });
await mkdir(functionFolder, { recursive: true });
await Promise.all([
  buildPublicFolder(partner, join(output, "static")),
  buildHandler(functionFolder, "index"),
  writeFiles(join(functionFolder, "private"), {
    ...privateRecords,
    "records.csv": privateRecords[`${partner.caseRef}.csv`],
    "partner.json": JSON.stringify(partner),
  }),
  writeFile(join(functionFolder, ".vc-config.json"), JSON.stringify({ runtime: "nodejs22.x", handler: "index.mjs", launcherType: "Nodejs", shouldAddHelpers: false })),
  writeFile(join(output, "config.json"), JSON.stringify({ version: 3, routes: buildOutputRoutes() })),
]);
console.log(`Built ${partner.name} for ${place} use in sites/${site}.`);
