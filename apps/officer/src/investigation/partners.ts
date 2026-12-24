import type { PartnerId, Receipt } from "@faint-signal/core";
import { PARTNERS, verifyReceipt } from "@faint-signal/core";
import publicKeys from "../../../../town/public-keys.json";
import town from "../../../../town/town.json";

export interface Partner {
  id: PartnerId;
  name: string;
  kind: string;
  owns: string;
  accent: string;
  network: string;
  origin: string;
}

const place = import.meta.env.VITE_PLACE === "live" ? "live" : "local";

export const TOWN_NAME = town.name;

export const PARTNER: Record<PartnerId, Partner> = Object.fromEntries(
  PARTNERS.map((id) => {
    const { [place]: origin, name, kind, owns, accent, network } = town.partners[id];
    return [id, { id, name, kind, owns, accent, network, origin }];
  }),
) as Record<PartnerId, Partner>;

export const partnerAt = (address: string): Partner | undefined =>
  PARTNERS.map((id) => PARTNER[id]).find(({ origin }) => origin === address || new URL(origin).host === address);

export const isGenuine = (receipt: Receipt, caseRef: string): Promise<boolean> =>
  receipt.caseRef === caseRef && receipt.partner in PARTNER ? verifyReceipt(receipt, publicKeys[receipt.partner]) : Promise.resolve(false);
