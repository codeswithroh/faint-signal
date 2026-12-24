import { createKeyPair } from "@faint-signal/core";
import type { SiteTemplate } from "@faint-signal/signal-kit";
import { completePartner, packSite, toNetworkName } from "@faint-signal/signal-kit";
import type { PartnerId } from "@faint-signal/core";
import { strToU8, zip } from "fflate";

export interface SiteDraft {
  partner: PartnerId;
  name: string;
  owns: string;
  kind: string;
  accent: string;
  questions: string[];
  csv: string;
  simulated: boolean;
}

const fromBase64 = (text: string): Uint8Array => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

const read = async (path: string): Promise<Response> => {
  const response = await fetch(`/${path}`);
  if (!response.ok) throw new Error("Part of the kit did not download. Try again.");
  return response;
};

export const makeZip = async (draft: SiteDraft, onProgress: (share: number) => void): Promise<Uint8Array<ArrayBuffer>> => {
  onProgress(0.05);
  const template: SiteTemplate = await (await read(`kit/${draft.partner}.json`)).json();
  const { privateKey, publicKey } = await createKeyPair();
  const { csv, ...about } = draft;
  const partner = completePartner({
    ...about,
    network: toNetworkName(draft.name),
    callers: [location.origin],
    officerUrl: location.origin,
    caseRef: "records",
    publicKey: { kty: publicKey.kty, crv: publicKey.crv, x: publicKey.x, y: publicKey.y },
  });
  let done = 0;
  const runtime = await Promise.all(
    template.runtime.map(async (path) => {
      const bytes = new Uint8Array(await (await read(path)).arrayBuffer());
      done += 1;
      onProgress(0.1 + (0.8 * done) / template.runtime.length);
      return [`public/${path}`, bytes] as const;
    }),
  );
  const site = packSite({ template, partner, privateKey, csv });
  const files = Object.fromEntries([
    ...Object.entries(site).map(([path, text]) => [path, strToU8(text)]),
    ...Object.entries(template.binary).map(([path, text]) => [`public/${path}`, fromBase64(text)]),
    ...runtime,
  ]);
  return new Promise((resolve, reject) => {
    zip(files, { level: 6 }, (error, bytes) => {
      if (error) return reject(error);
      onProgress(1);
      resolve(bytes as Uint8Array<ArrayBuffer>);
    });
  });
};
