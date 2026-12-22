import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Test content is exported to its own folder, so it can never be deployed.
  ...(process.env.FACET_CONTENT ? { distDir: "out-test" } : {}),
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
};

export default nextConfig;
