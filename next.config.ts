import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  productionBrowserSourceMaps: true,
  async redirects() {
    return [{ source: "/resume", destination: "/cv", permanent: false }];
  },
  // Like the CV page, the PDF stays out of search results: it holds personal contact details
  async headers() {
    return [{ source: "/:file*.pdf", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

export default nextConfig;
