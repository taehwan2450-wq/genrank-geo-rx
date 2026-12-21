import { measurementWeek } from "./week";

export const GENRANK_SITE = "https://www.genrank.com";
export const GENRANK_KO = `${GENRANK_SITE}/ko-kr`;

/** GenRank 업종(카테고리) 페이지: https://www.genrank.com/ko-kr/c/{key} */
export function genrankCategoryUrl(key: string): string {
  return `${GENRANK_KO}/c/${encodeURIComponent(key)}`;
}

/** GenRank 측정 주차(에디션) × 업종 페이지: https://www.genrank.com/ko-kr/w/2026-52/c/{key} */
export function genrankWeekUrl(weekStart: string | null | undefined, categoryKey: string): string | null {
  const week = measurementWeek(weekStart);
  if (!week) return null;
  const weekSlug = week.isoLabel.replace(/주$/, "");
  return `${GENRANK_KO}/w/${weekSlug}/c/${encodeURIComponent(categoryKey)}`;
}

/** GenRank 엔티티(브랜드) 페이지: https://www.genrank.com/ko-kr/e/{slug} */
export function genrankEntityUrl(slug: string): string {
  return `${GENRANK_KO}/e/${encodeURIComponent(slug)}`;
}

/** GenRank 질문 페이지: https://www.genrank.com/ko-kr/q/{slug} */
export function genrankQuestionUrl(slug: string): string {
  return `${GENRANK_KO}/q/${encodeURIComponent(slug)}`;
}

/** GenRank 전체 출처(인용) 페이지 */
export const GENRANK_SOURCES_URL = `${GENRANK_KO}/sources`;
export const genrankSourcesUrl = GENRANK_SOURCES_URL;
