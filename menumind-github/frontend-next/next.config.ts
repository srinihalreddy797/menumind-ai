import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Parent folders contain other lockfiles; pin the workspace root to this app.
  turbopack: { root: path.resolve(".") },
};

export default nextConfig;
