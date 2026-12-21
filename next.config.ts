import type { NextConfig } from "next";

const OLD_CATEGORY_KEYS = [
  "services-health-dental",
  "places-study-cafes",
  "services-restaurant-brands",
  "software-ecommerce-platforms",
  "software-ai-assistants",
];

const nextConfig: NextConfig = {
  /* config options here */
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
   * 과거 버전(v1~v9) 주소 정리.
   * - 이전 예시 업종 리포트 `/c/{옛 업종}` → 첫 화면
   * - 그 밖의 `/c/{업종}` → 이번 주 판독표 `/?c={업종}`
   * - `/b/*`, `/q/*`, `/play/*`, `/design` → 첫 화면
   */
  async redirects() {
    return [
      ...OLD_CATEGORY_KEYS.map((key) => ({ source: `/c/${key}`, destination: "/", permanent: false })),
      { source: "/c/:key", destination: "/?c=:key", permanent: false },
      { source: "/b/:path*", destination: "/", permanent: false },
      { source: "/q/:path*", destination: "/", permanent: false },
      { source: "/play/:path*", destination: "/", permanent: false },
      { source: "/design", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
