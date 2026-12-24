import type { PartnerId } from "@faint-signal/core";
import type { SiteFiles } from "./files.ts";
import { hostFiles, publicFiles } from "./files.ts";
import type { PartnerFile } from "./partner.ts";
import { completePartner } from "./partner.ts";

export interface SiteTemplate {
  runtime: string[];
  text: SiteFiles;
  binary: SiteFiles;
  api: SiteFiles;
}

export interface PackOptions {
  template: SiteTemplate;
  partner: PartnerFile;
  privateKey: JsonWebKey;
  csv: string;
}

export const BLANK_NAME = "SIGNAL SITE NAME";
export const BLANK_NETWORK = "signal_site_network";

export const blankPartner = (partner: PartnerId, officerUrl: string): PartnerFile =>
  completePartner({
    partner,
    name: BLANK_NAME,
    kind: "",
    owns: "",
    accent: "#1f5e5b",
    network: BLANK_NETWORK,
    callers: [officerUrl],
    officerUrl,
    caseRef: "records",
    simulated: false,
    publicKey: {},
  });

const insideJson = (text: string): string => JSON.stringify(text).slice(1, -1);

const fill = (text: string, partner: PartnerFile): string =>
  text.replaceAll(BLANK_NAME, insideJson(partner.name)).replaceAll(BLANK_NETWORK, partner.network);

export const packSite = ({ template, partner, privateKey, csv }: PackOptions): SiteFiles => {
  const filled = Object.entries(template.text).map(([path, text]) => [path.replace(BLANK_NETWORK, partner.network), fill(text, partner)]);
  const site: SiteFiles = { ...Object.fromEntries(filled), "partner.json": publicFiles(partner)["partner.json"] };
  return {
    ...Object.fromEntries(Object.entries(site).map(([path, text]) => [`public/${path}`, text])),
    ...hostFiles(partner),
    ...Object.fromEntries(Object.entries(template.api).map(([name, code]) => [`api/${name}`, code])),
    "private/partner.json": JSON.stringify(partner),
    "private/records.csv": csv,
    "SIGNING_JWK.txt": JSON.stringify(privateKey),
  };
};
