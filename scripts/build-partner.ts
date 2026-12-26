import type { PartnerId } from "@faint-signal/core";
import { DRILLS } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import type { SiteFiles } from "@faint-signal/signal-kit";
import { formatCsv, townRows } from "@faint-signal/signal-kit";
import { FUNCTION_CONFIG, HANDLER_NAMES, SIGNING_KEY_FILE, buildHandler, buildPublicFolder, writeFiles } from "@faint-signal/signal-kit/node";
import { functionFolder, staticFolder } from "./hosting.ts";
import type { Place } from "./town.ts";
import { partnerFile, signingKey } from "./town.ts";

export const buildPartner = async (id: PartnerId, place: Place): Promise<void> => {
  const partner = partnerFile(id, place);
  const records: SiteFiles = Object.fromEntries(DRILLS.map((drill) => [`${drill.id}.csv`, formatCsv(townRows(drillRecords(drill.id), id, drill.endDate))]));
  const privateFiles: SiteFiles = Object.fromEntries(
    Object.entries({ ...records, "records.csv": records[`${partner.caseRef}.csv`], "partner.json": JSON.stringify(partner), [SIGNING_KEY_FILE]: signingKey(id) }).map(([name, text]) => [`private/${name}`, text]),
  );
  await Promise.all([
    buildPublicFolder(partner, staticFolder(id)),
    ...HANDLER_NAMES.map(async (name) => {
      await buildHandler(functionFolder(name, id), name, "index");
      await writeFiles(functionFolder(name, id), { ".vc-config.json": FUNCTION_CONFIG, ...privateFiles });
    }),
  ]);
  console.log(`Built ${partner.name} for ${place} use.`);
};
