import { join } from "node:path";
import type { PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import { HEADER_RULES, headerRoutes } from "@faint-signal/signal-kit";
import type { Place } from "./town.ts";
import { ROOT, TOWN } from "./town.ts";

const SITES = "_sites";

export const OUTPUT = join(ROOT, "apps/officer/.vercel/output");
export const OFFICER_PAGES: readonly string[] = ["/desk", "/evidence", "/break-in", "/kit"];

export const staticFolder = (id?: PartnerId): string => join(OUTPUT, "static", ...(id ? [SITES, id] : []));
export const functionFolder = (name: string, id?: PartnerId): string => join(OUTPUT, "functions", ...(id ? [SITES, id] : []), `api/${name}.func`);

const partnerRoutes = (id: PartnerId, place: Place): object[] => {
  const has = [{ type: "host", value: new URL(TOWN.partners[id][place]).hostname }];
  return [
    { src: "^/$", has, dest: `/${SITES}/${id}/index.html` },
    { src: "^/(.*)$", has, dest: `/${SITES}/${id}/$1` },
  ];
};

export const hostingRoutes = (place: Place): object[] => [
  ...headerRoutes(HEADER_RULES),
  { src: `^/${SITES}(/.*)?$`, status: 404 },
  ...PARTNERS.flatMap((id) => partnerRoutes(id, place)),
  { handle: "filesystem" },
  { src: `^(${OFFICER_PAGES.join("|")})/?$`, dest: "/index.html" },
];
