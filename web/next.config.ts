import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  outputFileTracingRoot: __dirname,
  output: "standalone",
  env: {
    NEXT_PUBLIC_RUN_TRANSPORT: process.env.NEXT_PUBLIC_RUN_TRANSPORT ?? (process.env.VERCEL === "1" ? "poll" : "websocket"),
  },
};

export default nextConfig;
