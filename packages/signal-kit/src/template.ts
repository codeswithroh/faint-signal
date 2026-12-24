import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PartnerId } from "@faint-signal/core";
import type { SiteFiles } from "./files.ts";
import { HANDLER_NAMES, buildHandler, buildPublicFolder } from "./node.ts";
import type { SiteTemplate } from "./pack.ts";
import { blankPartner } from "./pack.ts";

const BINARY = /\.(webp|woff2|png|jpg)$/;

const readAll = async (folder: string, names: string[], encoding: "utf8" | "base64"): Promise<SiteFiles> =>
  Object.fromEntries(await Promise.all(names.map(async (name) => [name, await readFile(join(folder, name), encoding)])));

export const buildTemplate = async (partner: PartnerId, officerUrl: string): Promise<SiteTemplate> => {
  const folder = await mkdtemp(join(tmpdir(), "signal-kit-"));
  try {
    const [site, api] = [join(folder, "site"), join(folder, "api")];
    await Promise.all([buildPublicFolder(blankPartner(partner, officerUrl), site), ...HANDLER_NAMES.map((name) => buildHandler(api, name))]);
    const found = await readdir(site, { recursive: true, withFileTypes: true });
    const names = found.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(site.length + 1));
    const own = names.filter((name) => !name.startsWith("runtime/"));
    return {
      runtime: names.filter((name) => name.startsWith("runtime/")),
      text: await readAll(site, own.filter((name) => !BINARY.test(name)), "utf8"),
      binary: await readAll(site, own.filter((name) => BINARY.test(name)), "base64"),
      api: await readAll(api, HANDLER_NAMES.map((name) => `${name}.mjs`), "utf8"),
    };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
};
