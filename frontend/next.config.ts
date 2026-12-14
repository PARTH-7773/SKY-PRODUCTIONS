import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve("."),
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
