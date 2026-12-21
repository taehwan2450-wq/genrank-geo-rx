export const SITE_URL = "https://genrank-geo-rx.vercel.app";

export interface OgParams {
  /** 카드의 큰 제목 (페이지마다 다름) */
  title: string;
  /** 한 줄 설명 */
  sub?: string;
  /** 주황 배지 문구 (예: "28점 → 100점", "2026-52주") */
  badge?: string;
  /** 상단 바 오른쪽 문구 */
  kicker?: string;
  /** 하단 왼쪽 문구 (기본: 데이터 출처: GenRank.com · 측정 주차 …) */
  foot?: string;
}

/** 페이지·분석 결과마다 다른 1200×630 OG 이미지 주소 (/api/og) */
export function ogImageUrl(params: OgParams): string {
  const sp = new URLSearchParams();
  sp.set("title", params.title);
  if (params.sub) sp.set("sub", params.sub);
  if (params.badge) sp.set("badge", params.badge);
  if (params.kicker) sp.set("kicker", params.kicker);
  if (params.foot) sp.set("foot", params.foot);
  return `${SITE_URL}/api/og?${sp.toString()}`;
}

export function ogImageMeta(params: OgParams): { url: string; width: number; height: number; alt: string }[] {
  return [{ url: ogImageUrl(params), width: 1200, height: 630, alt: params.title }];
}
