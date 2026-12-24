import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createKeyPair, questionsFor } from "@faint-signal/core";
import { drillRecords } from "@faint-signal/core/drill-truth";
import { afterAll, describe, expect, it } from "vitest";
import { BLANK_NAME, BLANK_NETWORK, completePartner, formatCsv, packSite, townRows } from "../src/index.ts";
import { writeFiles } from "../src/node.ts";
import { buildTemplate } from "../src/template.ts";

const OFFICER = "https://officer.example";
const NAME = 'Lakeside "Family" Clinic';
const folder = await mkdtemp(join(tmpdir(), "packed-"));
const { privateKey, publicKey } = await createKeyPair();
const partner = completePartner({
  partner: "clinic", name: NAME, kind: "Clinic", owns: "visit notes", accent: "#1f5e5b", callers: [OFFICER], officerUrl: OFFICER, caseRef: "records", simulated: true, publicKey,
  questions: questionsFor("clinic").map(({ id }) => id),
});
const csv = formatCsv(townRows(drillRecords("drill-1"), "clinic", "2026-03-08"));
const files = packSite({ template: await buildTemplate("clinic", OFFICER), partner, privateKey, csv });

afterAll(() => rm(folder, { recursive: true, force: true }));

describe("a packed site", () => {
  it("leaves no blanks and stays valid JSON for an awkward name", () => {
    for (const [path, text] of Object.entries(files)) {
      expect(path).not.toContain(BLANK_NETWORK);
      expect(text, path).not.toContain(BLANK_NAME);
      expect(text, path).not.toContain(BLANK_NETWORK);
      if (path.endsWith(".json")) expect(() => JSON.parse(text), path).not.toThrow();
    }
    expect(files["public/agent-manifest.json"]).toContain(JSON.stringify(NAME));
  });

  it("puts no record and no private key in the public folder", () => {
    const [secret, lines] = [privateKey.d!, csv.split("\n").slice(1, 40)];
    const open = Object.entries(files).filter(([path]) => path.startsWith("public/"));
    expect(open.length).toBeGreaterThan(8);
    for (const [path, text] of open) {
      expect(text, path).not.toContain(secret);
      for (const line of lines) expect(text, path).not.toContain(line);
    }
  });

  it("uploads the records to the function but never the key file", () => {
    expect(files[".vercelignore"]).toContain("SIGNING_JWK.txt");
    expect(files[".vercelignore"]).not.toContain("private");
  });

  it("answers as it stands on disk", async () => {
    await writeFiles(folder, files);
    expect((await stat(join(folder, "api/answer.mjs"))).isFile()).toBe(true);
    const here = process.cwd;
    process.cwd = () => folder;
    process.env.SIGNING_JWK = files["SIGNING_JWK.txt"];
    const { default: answer } = await import(/* @vite-ignore */ `file://${join(folder, "api/answer.mjs")}`);
    let body = "";
    await answer({ method: "POST", body: { question: "clinic.visits.north", caseRef: "drill-9" } }, { writeHead: () => undefined, end: (text: string) => { body = text; } });
    process.cwd = here;
    expect(JSON.parse(body)).toMatchObject({ ok: true, receipt: { partner: "clinic", question: "clinic.visits.north", level: 3 } });
  });
});
