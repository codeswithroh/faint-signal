import { rm } from "node:fs/promises";
import { PARTNERS } from "@faint-signal/core";
import { writeFiles } from "@faint-signal/signal-kit/node";
import { buildOfficer } from "./build-officer.ts";
import { buildPartner } from "./build-partner.ts";
import { OUTPUT, hostingRoutes } from "./hosting.ts";
import type { Place } from "./town.ts";

const place = (process.argv[2] ?? "local") as Place;

await rm(OUTPUT, { recursive: true, force: true });
await buildOfficer(place);
await Promise.all(PARTNERS.map((id) => buildPartner(id, place)));
await writeFiles(OUTPUT, { "config.json": JSON.stringify({ version: 3, routes: hostingRoutes(place) }) });
