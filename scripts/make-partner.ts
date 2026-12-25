import { chmod, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { PartnerId } from "@faint-signal/core";
import { PARTNERS, createKeyPair, describeQuestion, levelText, meaningOf } from "@faint-signal/core";
import { DAILY_RECORDS, answerFromRows, completePartner, packSite, readRecords } from "@faint-signal/signal-kit";
import { copyRuntime, writeFiles } from "@faint-signal/signal-kit/node";
import { buildTemplate } from "@faint-signal/signal-kit/template";
import town from "../town/town.json" with { type: "json" };

const USAGE = `npm run partner -- --kind ${PARTNERS.join("|")} --name "Lakeside Pharmacy" --csv records.csv --out lakeside`;

const { values } = parseArgs({
  options: { kind: { type: "string" }, name: { type: "string" }, csv: { type: "string" }, out: { type: "string" }, officer: { type: "string", default: town.officer.live } },
});
const { kind, name, csv: source, out, officer } = values;
if (!PARTNERS.includes(kind as PartnerId) || !name || !source || !out) throw new Error(`Usage: ${USAGE}`);

const id = kind as PartnerId;
const csv = await readFile(source, "utf8");
const { rows, questions } = readRecords(id, csv);
const { privateKey, publicKey: { kty, crv, x, y } } = await createKeyPair();
const { kind: kindName, accent } = town.partners[id];
const partner = completePartner({ partner: id, name, kind: kindName, owns: DAILY_RECORDS[id], accent, questions, callers: [officer], officerUrl: officer, caseRef: "records", simulated: false, publicKey: { kty, crv, x, y } });
const template = await buildTemplate(id, officer);
const folder = resolve(out);

await writeFiles(folder, packSite({ template, partner, privateKey, csv }));
await Promise.all([
  copyRuntime(join(folder, "public")),
  writeFiles(join(folder, "public"), template.binary, "base64"),
  chmod(join(folder, "SIGNING_JWK.txt"), 0o600),
]);

console.log(`${name} is ready in ${folder}. This week it would say:`);
questions.forEach((question) => {
  const level = answerFromRows(rows, question);
  console.log(`  ${describeQuestion(question).short}: ${level === null ? "too few people to say" : `${levelText(level)}, ${meaningOf(level)}`}`);
});
