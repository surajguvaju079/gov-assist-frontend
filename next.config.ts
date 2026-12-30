import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Isolate preview builds from a running development server.
  distDir: process.env.GOVASSIST_DIST_DIR || ".next",
  // Use TypeScript's compiler API: the CLI subprocess in this environment
  // returns invalid --showConfig output. Type checking remains enabled.
  experimental: { useTypeScriptCli: false, agentUpgrade: "security" },
};
export default nextConfig;
