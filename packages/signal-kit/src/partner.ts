import type { PartnerId } from "@faint-signal/core";
import { questionsFor } from "@faint-signal/core";

export interface PartnerFile {
  partner: PartnerId;
  name: string;
  kind: string;
  owns: string;
  accent: string;
  network: string;
  questions: string[];
  callers: string[];
  officerUrl: string;
  caseRef: string;
  simulated: boolean;
  publicKey: JsonWebKey;
}

export const DAILY_RECORDS: Record<PartnerId, string> = {
  water: "daily treatment readings and works logs",
  pharmacy: "daily sales of stomach remedies",
  school: "daily attendance registers",
  clinic: "daily visit notes and triage reasons",
};

export const readingKey = (partner: PartnerId): string => `reading_${partner}`;

export const toNetworkName = (name: string): string =>
  `${name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "signal"}_desk`;

export type PartnerInput = Omit<PartnerFile, "network" | "questions"> & Partial<Pick<PartnerFile, "network" | "questions">>;

export const completePartner = (input: PartnerInput): PartnerFile => ({
  ...input,
  network: input.network ?? toNetworkName(input.name),
  questions: input.questions ?? questionsFor(input.partner).map((question) => question.id),
});
