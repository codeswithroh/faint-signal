import type { Answer, PartnerId } from "./questions.ts";

export interface Receipt {
  version: 2;
  partner: PartnerId;
  question: string;
  caseRef: string;
  weekEnding: string;
  level: Answer;
  signature: string;
}

export type UnsignedReceipt = Omit<Receipt, "signature">;

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" } as const;
const SIGNING = { name: "ECDSA", hash: "SHA-256" } as const;

const payload = (receipt: UnsignedReceipt): Uint8Array<ArrayBuffer> =>
  new Uint8Array(new TextEncoder().encode(
    ["faint-signal", receipt.version, receipt.partner, receipt.question, receipt.caseRef, receipt.weekEnding, receipt.level ?? "too-few"].join("|"),
  ));

const toText = (bytes: ArrayBuffer): string => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const toBytes = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

export const createKeyPair = async (): Promise<{ privateKey: JsonWebKey; publicKey: JsonWebKey }> => {
  const pair = (await crypto.subtle.generateKey(ALGORITHM, true, ["sign", "verify"])) as CryptoKeyPair;
  return {
    privateKey: await crypto.subtle.exportKey("jwk", pair.privateKey),
    publicKey: await crypto.subtle.exportKey("jwk", pair.publicKey),
  };
};

export const signReceipt = async (receipt: UnsignedReceipt, privateKey: JsonWebKey): Promise<Receipt> => {
  const key = await crypto.subtle.importKey("jwk", privateKey, ALGORITHM, false, ["sign"]);
  return { ...receipt, signature: toText(await crypto.subtle.sign(SIGNING, key, payload(receipt))) };
};

export const verifyReceipt = async (receipt: Receipt, publicKey: JsonWebKey): Promise<boolean> => {
  try {
    const key = await crypto.subtle.importKey("jwk", { ...publicKey, key_ops: ["verify"] }, ALGORITHM, false, ["verify"]);
    return await crypto.subtle.verify(SIGNING, key, toBytes(receipt.signature), payload(receipt));
  } catch {
    return false;
  }
};
