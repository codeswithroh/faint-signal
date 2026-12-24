const ROUTER = "https://api.otari.ai/api/v1";

export interface ManifestInput {
  brand: string;
  network: string;
  frontAgent: string;
  description: string;
  tags: string[];
  sampleQueries: string[];
  peers: string[];
  peerNote: string;
  color: string;
  actions: string[];
}

export const siteManifest = (site: ManifestInput): object => ({
  brand: site.brand,
  networks: [
    {
      name: site.network,
      front_man: site.frontAgent,
      hocon: `./${site.network}.network.json`,
      description: site.description,
      tags: site.tags,
      sample_queries: site.sampleQueries,
    },
  ],
  llm_router: { base_url: ROUTER, mock: false, byok_router: ROUTER },
  allowed_peers: site.peers,
  peer_policy: { mode: "closed", deny_origins: [], note: site.peerNote },
  agent_mcp: {
    protocol: "nsdeploy-agent-mcp/v1",
    network: site.network,
    front_man: site.frontAgent,
    available: false,
    reason: "This is a static bundle; a public MCP facade requires an application host.",
  },
  theme: { primary: site.color },
  linking: {
    protocol: "nsdeploy-link/v1",
    exports: [{ network: site.network, front_man: site.frontAgent, aliases: [site.network, site.frontAgent], url: site.network }],
    imports: [],
    link_updates: { mode: "browser-local" },
  },
  deployment: {
    mode: "static",
    self_contained_runtime: true,
    browser_mock: false,
    direct_byok: true,
    direct_mcp_requires_cors: true,
    public_mcp_facade: false,
  },
  actions: { version: 1, module: "./site-actions.js", bridge: "./bridge/action-bridge.html", agentTools: site.actions },
});
