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
   * 옛 주소(v1~v14) 리다이렉트.
   * - /item/{category}/{slug} → /p/{slug} (제품 페이지)
   * - /palette/{category} → /category/{category} (카테고리 페이지)
   * - /room/{preset}, /room, /palette, /item → / (첫 화면 계산기)
   * 옛 /q/:path* → / 리다이렉트는 새 대표 질문 페이지 /q/[slug] 와 충돌하므로 제거했다.
   * 옛 주소(/item · /palette · /room)는 308(permanent)로 새 주소에 연결한다.
   */
  async redirects() {
    return [
      { source: "/item/:category/:slug", destination: "/p/:slug", permanent: true },
      { source: "/item", destination: "/", permanent: true },
      { source: "/item/:path*", destination: "/", permanent: true },
      { source: "/palette/:category", destination: "/category/:category", permanent: true },
      { source: "/palette", destination: "/", permanent: true },
      { source: "/palette/:path*", destination: "/", permanent: true },
      { source: "/room", destination: "/", permanent: true },
      { source: "/room/:path*", destination: "/", permanent: true },
      // v1~v12 시절 옛 주소
      { source: "/bubble/:path*", destination: "/", permanent: false },
      { source: "/c/:key", destination: "/", permanent: false },
      { source: "/b/:path*", destination: "/", permanent: false },
      { source: "/play/:path*", destination: "/", permanent: false },
      { source: "/design", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
