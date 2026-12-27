import { join } from "node:path";
import { PARTNERS } from "@faint-signal/core";
import { FUNCTION_CONFIG, buildNetwork, bundle, copyRuntime, writeFiles } from "@faint-signal/signal-kit/node";
import { buildTemplate } from "@faint-signal/signal-kit/template";
import { build } from "vite";
import { NETWORK_NAME, officerFiles } from "../apps/officer/network/investigator.ts";
import { functionFolder, staticFolder } from "./hosting.ts";
import type { Place } from "./town.ts";
import { ROOT, TOWN, partnerFile } from "./town.ts";

export const buildOfficer = async (place: Place): Promise<void> => {
  const root = join(ROOT, "apps/officer");
  const folder = staticFolder();
  process.env.VITE_PLACE = place;
  await build({ root, configFile: join(root, "vite.config.ts"), logLevel: "warn", build: { outDir: folder } });
  await copyRuntime(folder);
  await bundle({ "bridge/bridge-actions": join(root, "bridge/shared-reads.ts") }, folder);
  await writeFiles(folder, officerFiles(PARTNERS.map((id) => ({ file: partnerFile(id, place), origin: TOWN.partners[id][place] }))));
  await Promise.all([
    buildNetwork(folder, NETWORK_NAME),
    ...PARTNERS.map(async (id) => writeFiles(join(folder, "kit"), { [`${id}.json`]: JSON.stringify(await buildTemplate(id, TOWN.officer[place])) })),
    bundle({ index: join(ROOT, "scripts/officer-mcp.ts") }, functionFolder("mcp"), "node"),
    writeFiles(functionFolder("mcp"), { ".vc-config.json": FUNCTION_CONFIG }),
  ]);
  console.log(`Built the officer's desk for ${place} use.`);
};
