import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:8080";

// Production is a static export that the backend serves, so /api is same-origin.
// Rewrites do not exist in a static export, so the proxy is for development only.
export default function config(phase: string): NextConfig {
  const shared: NextConfig = {
    trailingSlash: true,
    skipTrailingSlashRedirect: true,
    turbopack: {
      rules: {
        "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
      },
    },
  };
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...shared,
      rewrites: async () => [
        { source: "/api/:path*", destination: `${API_ORIGIN}/api/:path*` },
      ],
    };
  }
  return { ...shared, output: "export" };
}
