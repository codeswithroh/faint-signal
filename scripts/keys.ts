import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PARTNERS, createKeyPair } from "@faint-signal/core";

const PRIVATE_DIR = ".keys";
const PUBLIC_FILE = "town/public-keys.json";

mkdirSync(PRIVATE_DIR, { recursive: true, mode: 0o700 });
const publicKeys = existsSync(PUBLIC_FILE) ? JSON.parse(readFileSync(PUBLIC_FILE, "utf8")) : {};
for (const partner of PARTNERS) {
  const file = `${PRIVATE_DIR}/${partner}.json`;
  if (existsSync(file)) continue;
  const { privateKey, publicKey } = await createKeyPair();
  writeFileSync(file, JSON.stringify(privateKey), { mode: 0o600 });
  publicKeys[partner] = { kty: publicKey.kty, crv: publicKey.crv, x: publicKey.x, y: publicKey.y };
}
writeFileSync(PUBLIC_FILE, `${JSON.stringify(publicKeys, null, 2)}\n`);
console.log(`Private keys are in ${PRIVATE_DIR}/ and stay out of git. Public keys are in ${PUBLIC_FILE}.`);
