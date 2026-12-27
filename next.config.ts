import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Use TypeScript's compiler API: the CLI subprocess in this environment
  // returns invalid --showConfig output. Type checking remains enabled.
  experimental: { useTypeScriptCli: false, agentUpgrade: "security" },
};
export default nextConfig;
