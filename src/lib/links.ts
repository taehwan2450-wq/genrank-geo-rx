import { measurementWeek } from "./week";

export const GENRANK_SITE = "https://www.genrank.com";
export const GENRANK_KO = `${GENRANK_SITE}/ko-kr`;

/** GenRank 업종(카테고리) 페이지 경로: /ko-kr/c/{key} */
export function genrankCategoryPath(key: string): string {
  return `/ko-kr/c/${encodeURIComponent(key)}`;
}

/** GenRank 측정 주차(에디션) × 업종 페이지 경로: /ko-kr/w/2026-52/c/{key} */
export function genrankWeekPath(weekStart: string | null | undefined, categoryKey: string): string | null {
  const week = measurementWeek(weekStart);
  if (!week) return null;
  const weekSlug = week.isoLabel.replace(/주$/, "");
  return `/ko-kr/w/${weekSlug}/c/${encodeURIComponent(categoryKey)}`;
}

/** GenRank 엔티티(브랜드) 페이지 경로: /ko-kr/e/{slug} */
export function genrankEntityPath(slug: string): string {
  return `/ko-kr/e/${encodeURIComponent(slug)}`;
}

/** GenRank 질문 페이지 경로: /ko-kr/q/{slug} */
export function genrankQuestionPath(slug: string): string {
  return `/ko-kr/q/${encodeURIComponent(slug)}`;
}

/** GenRank 업종(카테고리) 페이지: https://www.genrank.com/ko-kr/c/{key} */
export function genrankCategoryUrl(key: string): string {
  return `${GENRANK_SITE}${genrankCategoryPath(key)}`;
}

/** GenRank 측정 주차(에디션) × 업종 페이지: https://www.genrank.com/ko-kr/w/2026-52/c/{key} */
export function genrankWeekUrl(weekStart: string | null | undefined, categoryKey: string): string | null {
  const path = genrankWeekPath(weekStart, categoryKey);
  return path ? `${GENRANK_SITE}${path}` : null;
}

/** GenRank 엔티티(브랜드) 페이지: https://www.genrank.com/ko-kr/e/{slug} */
export function genrankEntityUrl(slug: string): string {
  return `${GENRANK_SITE}${genrankEntityPath(slug)}`;
}

/** GenRank 질문 페이지: https://www.genrank.com/ko-kr/q/{slug} */
export function genrankQuestionUrl(slug: string): string {
  return `${GENRANK_SITE}${genrankQuestionPath(slug)}`;
}

/** 전체 주소에서 화면에 보여 줄 경로(/ko-kr/…)를 꺼낸다. 한글 슬러그는 사람이 읽도록 디코드한다. */
export function genrankDisplayPath(href: string): string {
  const path = href.replace(GENRANK_SITE, "");
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** 링크 텍스트에 실제 목적지가 드러나도록 호스트+경로(genrank.com/ko-kr/…)를 돌려준다. */
export function genrankDisplayUrl(href: string): string {
  if (!href.startsWith(GENRANK_SITE)) return href.replace(/^https?:\/\//, "");
  return `genrank.com${genrankDisplayPath(href)}`;
}

export interface MapSearchLink {
  label: string;
  /** 실제 목적지 호스트 (링크 텍스트에 함께 표기) */
  host: string;
  href: string;
}

/**
 * 실제 지도 검색 링크 3종(네이버지도 · 카카오맵 · 구글 지도).
 * 좌표를 지어내지 않고, GenRank 실측 응답에 등장한 장소·브랜드 이름을 검색어로 넘긴다.
 */
export function mapSearchLinks(query: string | null | undefined): MapSearchLink[] {
  const q = (query ?? "").trim();
  if (!q) return [];
  const enc = encodeURIComponent(q);
  return [
    { label: "네이버지도", host: "map.naver.com", href: `https://map.naver.com/p/search/${enc}` },
    { label: "카카오맵", host: "map.kakao.com", href: `https://map.kakao.com/?q=${enc}` },
    { label: "구글 지도", host: "google.com/maps", href: `https://www.google.com/maps/search/?api=1&query=${enc}` },
  ];
}

/** GenRank 전체 출처(인용) 페이지 */
export const GENRANK_SOURCES_URL = `${GENRANK_KO}/sources`;
export const genrankSourcesUrl = GENRANK_SOURCES_URL;
