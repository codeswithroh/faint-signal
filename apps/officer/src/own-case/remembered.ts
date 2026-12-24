import type { PartnerId } from "@faint-signal/core";

export type Source = { from: "site"; address: string } | { from: "file"; label: string; csv: string };
export type Sources = Partial<Record<PartnerId, Source>>;
export type OwnCase = { kind: "new-york"; sunday: string } | { kind: "live" } | { kind: "own"; sources: Sources };

const KEY = "own-case";

export const remember = (own: OwnCase): void => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(own));
  } catch {
    sessionStorage.removeItem(KEY);
  }
};

export const forgetOwnCase = (): void => sessionStorage.removeItem(KEY);

export const recall = (): OwnCase | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
};
