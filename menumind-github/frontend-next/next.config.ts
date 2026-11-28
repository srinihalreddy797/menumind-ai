import path from "node:path";

import type { NextConfig } from "next";

// Restaurant-supplied dish photos are served by the FastAPI backend (/media/...).
const api = new URL(process.env.NEXT_PUBLIC_MENUMIND_API_URL ?? "http://localhost:8000");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // React <ViewTransition>: dish photos and restaurant names morph between pages.
  experimental: { viewTransition: true },
  images: {
    // Only when the backend runs on this machine (local development); a deployed backend is public.
    dangerouslyAllowLocalIP: ["localhost", "127.0.0.1", "[::1]"].includes(api.hostname),
    remotePatterns: [
      {
        protocol: api.protocol.replace(":", "") as "http" | "https",
        hostname: api.hostname,
        port: api.port,
        pathname: "/media/**",
      },
    ],
  },
  // Parent folders contain other lockfiles; pin the workspace root to this app.
  turbopack: { root: path.resolve(".") },
};

export default nextConfig;
