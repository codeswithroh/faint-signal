import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { PartnerId } from "@faint-signal/core";
import { PARTNERS } from "@faint-signal/core";
import type { PartnerFile } from "@faint-signal/signal-kit";
import { completePartner } from "@faint-signal/signal-kit";
import town from "../town/town.json" with { type: "json" };
import publicKeys from "../town/public-keys.json" with { type: "json" };

export type Place = "live" | "local";

export const ROOT = fileURLToPath(new URL("../", import.meta.url));
export const TOWN = town;

export const partnerFile = (id: PartnerId, place: Place): PartnerFile => {
  const { name, kind, owns, accent, network } = town.partners[id];
  return completePartner({
    partner: id,
    name,
    kind,
    owns,
    accent,
    network,
    callers: [town.officer[place]],
    officerUrl: town.officer[place],
    caseRef: "drill-1",
    simulated: true,
    publicKey: publicKeys[id],
  });
};

export const partnerBySite = (site: string): PartnerId => {
  const id = PARTNERS.find((partner) => town.partners[partner].site === site);
  if (!id) throw new Error(`No partner site is named ${site}.`);
  return id;
};

export const signingKey = (id: PartnerId): string => process.env.SIGNING_JWK ?? readFileSync(`${ROOT}.keys/${id}.json`, "utf8");
