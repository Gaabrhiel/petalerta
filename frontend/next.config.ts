import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: false,
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
