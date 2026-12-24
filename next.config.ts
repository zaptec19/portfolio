import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  productionBrowserSourceMaps: true,
  async redirects() {
    return [{ source: "/resume", destination: "/cv", permanent: false }];
  },
};

export default nextConfig;
