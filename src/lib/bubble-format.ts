/** 「AI 거품 판독기」 공용 표기 함수 (클라이언트·서버 모두 사용, 무거운 의존성 없음). */

export function formatViews(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  return `${n.toLocaleString("ko-KR")}회`;
}

export function formatViewsPlain(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  return n.toLocaleString("ko-KR");
}

/** 부호 있는 격차: +K 는 AI가 과대 추천(거품), −K 는 AI가 놓친 보석. 유니코드 마이너스( − ) 사용. */
export function formatGap(g: number | null | undefined): string {
  if (g === null || g === undefined) return "–";
  if (g > 0) return `+${g}계단`;
  if (g < 0) return `−${Math.abs(g)}계단`;
  return "0계단";
}

export function gapTone(g: number | null | undefined): "bubble" | "gem" | "fair" | "excluded" {
  if (g === null || g === undefined) return "excluded";
  if (g >= 2) return "bubble";
  if (g <= -2) return "gem";
  return "fair";
}

export function gapWord(g: number | null | undefined): string {
  if (g === null || g === undefined) return "위키 집계 제외";
  if (g >= 2) return "AI 과대 추천";
  if (g <= -2) return "AI가 놓친 보석";
  if (g > 0) return "약한 거품";
  if (g < 0) return "약한 보석";
  return "균형";
}

export function formatPct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

/** 배수 표기: 5.12 → "5.1", 4.76 → "4.8" (v11 뉴스 환산용) */
export function ratioKo(r: number): string {
  return (Math.round(r * 10) / 10).toFixed(1);
}

export function formatDateKo(ymd: string): string {
  // 2026-12-21 → 12.21
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  return m ? `${Number(m[2])}.${Number(m[3])}` : ymd;
}

export function weekdayKo(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return ["일", "월", "화", "수", "목", "금", "토"][d.getUTCDay()];
}

export function wikiUrlFor(title: string): string {
  return `https://ko.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}

export function genrankEntityUrlFor(slug: string): string {
  return `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
}

export function displayUrl(href: string): string {
  const stripped = href.replace(/^https?:\/\//, "");
  try {
    return decodeURIComponent(stripped);
  } catch {
    return stripped;
  }
}

export function entitySlugPath(slug: string): string {
  return encodeURIComponent(slug);
}
