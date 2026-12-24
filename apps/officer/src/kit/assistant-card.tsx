import { PARTNERS } from "@faint-signal/core";
import { CopyButton } from "@faint-signal/look/copy-button";
import { PARTNER_ICON } from "@faint-signal/look/partner-look";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { PARTNER } from "../investigation/partners.ts";

const mcpAt = (origin: string): string => `${origin}/api/mcp`;

const SERVERS = [
  { key: "faint_signal", name: "The officer’s desk", does: "Plans and weighs", icon: MagnifyingGlassIcon, url: mcpAt(window.location.origin) },
  ...PARTNERS.map((id) => ({ key: PARTNER[id].network, name: PARTNER[id].name, does: "Answers in levels", icon: PARTNER_ICON[id], url: mcpAt(PARTNER[id].origin) })),
];

const SETTINGS = JSON.stringify({ mcpServers: Object.fromEntries(SERVERS.map(({ key, url }) => [key, { type: "http", url }])) }, null, 2);

export const AssistantCard = () => (
  <section className="assistant-card">
    <h2>Work a case from your own assistant.</h2>
    <p>Add these five MCP servers to any assistant that takes them. Then say “Work the first Faint Signal case”.</p>
    <ul>
      {SERVERS.map(({ key, name, does, icon: ServerIcon, url }) => (
        <li key={key}>
          <ServerIcon size={24} weight="fill" />
          <span><b>{name}</b> {does}<code>{url.replace("https://", "")}</code></span>
          <CopyButton text={url} label={`Copy the address of ${name}`} />
        </li>
      ))}
    </ul>
    <CopyButton text={SETTINGS} label="Copy settings for all five servers">Copy all five as settings</CopyButton>
  </section>
);
