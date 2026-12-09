import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  outputFileTracingRoot: __dirname,
  // Vercel packages Next.js assets itself. Standalone output is used by the
  // Docker image, where public/ is copied into the runtime stage separately.
  output: process.env.VERCEL === "1" ? undefined : "standalone",
  env: {
    NEXT_PUBLIC_RUN_TRANSPORT: process.env.NEXT_PUBLIC_RUN_TRANSPORT ?? (process.env.VERCEL === "1" ? "poll" : "websocket"),
  },
  async redirects() {
    if (process.env.NODE_ENV !== "development") return [];
    return [{
      source: "/:path*",
      has: [{ type: "host", value: "127\\.0\\.0\\.1" }],
      destination: "http://localhost:3000/:path*",
      permanent: false,
    }];
  },
};

export default nextConfig;
