import type { NextConfig } from "next";
import { DOOR_CATEGORIES, DOOR_PRODUCTS } from "./src/lib/door-products";

/**
 * 옛 주소(v1~v14) 리다이렉트 — 모두 308(permanent).
 * - 실제로 남아 있는 제품 9종: /item/{옛 category}/{slug} → /p/{slug}
 * - 실제로 남아 있는 카테고리 2종: /palette/{key} → /category/{key}
 * - 그 밖의 옛 제품·카테고리 경로(퀵슬립-q4 처럼 이 사이트에 없는 제품, 단종 W2421WAMR 포함)는
 *   모두 / 로 보낸다. → 404 로 떨어지는 리다이렉트를 만들지 않는다.
 * - 옛 /q/:path* → / 리다이렉트는 새 대표 질문 페이지 /q/[slug] 와 충돌하므로 두지 않는다.
 */
const productRedirects = DOOR_PRODUCTS.flatMap((p) => [
  // 브라우저가 보내는 퍼센트 인코딩 경로와 한글 소스 경로를 둘 다 받는다.
  { source: `/item/:category/${p.slug}`, destination: `/p/${p.slug}`, permanent: true },
  { source: `/item/:category/${encodeURIComponent(p.slug)}`, destination: `/p/${p.slug}`, permanent: true },
]);

const categoryRedirects = DOOR_CATEGORIES.map((c) => ({
  source: `/palette/${c.key}`,
  destination: `/category/${c.key}`,
  permanent: true,
}));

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
  async redirects() {
    return [
      ...productRedirects,
      ...categoryRedirects,
      // 단종으로 제외한 제품(W2421WAMR)의 새 주소 형식도 첫 화면으로.
      { source: "/p/lg-w2421wamr", destination: "/", permanent: true },
      // 남아 있지 않는 옛 제품·카테고리 경로는 모두 첫 화면으로.
      { source: "/item/:category/:slug", destination: "/", permanent: true },
      { source: "/item", destination: "/", permanent: true },
      { source: "/item/:path*", destination: "/", permanent: true },
      { source: "/palette/:category", destination: "/", permanent: true },
      { source: "/palette", destination: "/", permanent: true },
      { source: "/palette/:path*", destination: "/", permanent: true },
      { source: "/room", destination: "/", permanent: true },
      { source: "/room/:path*", destination: "/", permanent: true },
      // v1~v12 시절 옛 주소도 308로 첫 화면에 보낸다.
      { source: "/bubble/:path*", destination: "/", permanent: true },
      { source: "/c/:key", destination: "/", permanent: true },
      { source: "/b/:path*", destination: "/", permanent: true },
      { source: "/play/:path*", destination: "/", permanent: true },
      { source: "/design", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
