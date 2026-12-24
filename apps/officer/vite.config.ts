import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const BUILT_SITE = "http://localhost:4310";
const BUILT_PATHS = ["/runtime", "/kit/", "/bridge", "/agent-manifest.json", "/agent-mcp.json", "/links.json", "/faint_signal.hocon", "/faint_signal.network.json"];

export default defineConfig({
  plugins: [react()],
  server: { port: 4300, strictPort: true, proxy: Object.fromEntries(BUILT_PATHS.map((path) => [path, BUILT_SITE])) },
  build: { target: "es2022", emptyOutDir: true, chunkSizeWarningLimit: 900 },
});
