import { rm } from "node:fs/promises";
import { join } from "node:path";
import { DRILLS } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import type { SiteFiles } from "@faint-signal/signal-kit";
import { buildOutputRoutes, formatCsv, townRows } from "@faint-signal/signal-kit";
import type { HandlerName } from "@faint-signal/signal-kit/node";
import { FUNCTION_CONFIG, HANDLER_NAMES, buildHandler, buildPublicFolder, writeFiles } from "@faint-signal/signal-kit/node";
import type { Place } from "./town.ts";
import { ROOT, partnerBySite, partnerFile } from "./town.ts";

const [site, place = "live"] = process.argv.slice(2) as [string, Place?];
const id = partnerBySite(site);
const partner = partnerFile(id, place);
const output = join(ROOT, "sites", site, ".vercel/output");
const functionFolder = (name: HandlerName): string => join(output, `functions/api/${name}.func`);

const privateRecords: SiteFiles = Object.fromEntries(
  DRILLS.map((drill) => [`${drill.id}.csv`, formatCsv(townRows(drillRecords(drill.id), id, drill.endDate))]),
);

const privateFiles: SiteFiles = Object.fromEntries(
  Object.entries({ ...privateRecords, "records.csv": privateRecords[`${partner.caseRef}.csv`], "partner.json": JSON.stringify(partner) }).map(([name, text]) => [`private/${name}`, text]),
);

await rm(output, { recursive: true, force: true });
await Promise.all([
  buildPublicFolder(partner, join(output, "static")),
  ...HANDLER_NAMES.map(async (name) => {
    await buildHandler(functionFolder(name), name, "index");
    await writeFiles(functionFolder(name), { ".vc-config.json": FUNCTION_CONFIG, ...privateFiles });
  }),
  writeFiles(output, { "config.json": JSON.stringify({ version: 3, routes: buildOutputRoutes() }) }),
]);
console.log(`Built ${partner.name} for ${place} use in sites/${site}.`);
