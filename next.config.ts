import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * v1~v12 시절 주소는 v13 첫 화면으로 보낸다. (앱 정체성: 100% 원룸 도면 간섭 판정기)
   */
  async redirects() {
    return [
      { source: "/bubble/:path*", destination: "/", permanent: false },
      { source: "/c/:key", destination: "/", permanent: false },
      { source: "/b/:path*", destination: "/", permanent: false },
      { source: "/q/:path*", destination: "/", permanent: false },
      { source: "/play/:path*", destination: "/", permanent: false },
      { source: "/design", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
