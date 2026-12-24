import { PARTNERS } from "@faint-signal/core";
import { serveMcp } from "@faint-signal/mcp";
import { officerMcp } from "../apps/officer/mcp/desk-tools.ts";
import publicKeys from "../town/public-keys.json" with { type: "json" };
import town from "../town/town.json" with { type: "json" };

export const createOfficerMcp = (place: "live" | "local") => {
  const contacts = PARTNERS.map((id) => ({ id, name: town.partners[id].name, kind: town.partners[id].kind, site: town.partners[id][place], publicKey: publicKeys[id] }));
  return serveMcp(() => officerMcp(contacts));
};

export default createOfficerMcp("live");
