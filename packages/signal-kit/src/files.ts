import { HISTORY_DAYS } from "@faint-signal/core";
import { vercelHeaders } from "./hosting.ts";
import { agentManifest, linksFile, networkHocon } from "./network.ts";
import type { PartnerFile } from "./partner.ts";

export type SiteFiles = Record<string, string>;

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

export const publicFiles = (partner: PartnerFile): SiteFiles => ({
  "partner.json": json(partner),
  "agent-manifest.json": json(agentManifest(partner)),
  "links.json": json(linksFile(partner.network)),
  [`${partner.network}.hocon`]: networkHocon(partner),
});

export const hostFiles = (partner: PartnerFile): SiteFiles => ({
  "vercel.json": json({
    outputDirectory: "public",
    functions: { "api/answer.mjs": { includeFiles: "private/**" } },
    headers: vercelHeaders(),
  }),
  "package.json": json({ name: partner.network.replaceAll("_", "-"), private: true, type: "module", engines: { node: ">=22" } }),
  ".gitignore": "SIGNING_JWK.txt\nprivate/*.csv\n.env*\n",
  ".vercelignore": "SIGNING_JWK.txt\n.env*\n",
  "README.md": `# ${partner.name}

This folder is a finished signal desk. It answers ${partner.questions.length} fixed questions with a level from 0 to 3 and signs each answer.

1. Put your daily records in \`private/records.csv\`. The columns are \`date,measure,zone,value,whole\`, and the desk needs at least ${HISTORY_DAYS} days.
2. Deploy the folder to Vercel. No build step is needed.
3. Copy the text in \`SIGNING_JWK.txt\` into a secret environment variable named \`SIGNING_JWK\`, then delete the file.
4. Send the officer your address and the \`publicKey\` from \`public/partner.json\`.

Your CSV stays inside the server function. The only thing it returns is the question, the level and a signature.
`,
});
