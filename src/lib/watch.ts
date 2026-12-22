/**
 * 「AI 거품 판독기」 v10.1 — 바로 할 일(바로 아래 세 가지)의 브라우저 쪽 저장소 도우미.
 * - 주목 항목 저장: localStorage(bubble-watch-v1)에 기록하고 다음 주(2026-53주) 재측정 때 변화를 확인한다.
 * - 다음 주 점검 일정: 2026-12-28 09:00 KST(00:00 UTC) · 30분 전 알림 .ics 문자열을 만든다.
 * - 콘텐츠 제목 3안: 실측 숫자(순위·조회수·격차)만으로 제목 3안을 만든다.
 */

export const WATCH_EVENT = "bubble-watch-change";
export const WATCH_KEY = "bubble-watch-v1";

export interface RowActionData {
  categoryKey: string;
  categoryName: string;
  slug: string;
  name: string;
  aiRank: number;
  publicRank: number | null;
  gap: number | null;
  totalViews: number | null;
  weekIso: string;
  weekStart: string;
  sharePath: string;
  counterName?: string | null;
}

export interface WatchItem {
  categoryKey: string;
  categoryName: string;
  slug: string;
  name: string;
  aiRank: number;
  publicRank: number | null;
  gap: number | null;
  totalViews: number | null;
  weekIso: string;
  weekStart: string;
  sharePath: string;
  savedAt: string;
}

export function watchKeyOf(it: { categoryKey: string; slug: string }): string {
  return `${it.categoryKey}:${it.slug}`;
}

export function readWatch(): WatchItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WATCH_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is WatchItem =>
        Boolean(x) &&
        typeof (x as WatchItem).slug === "string" &&
        typeof (x as WatchItem).categoryKey === "string" &&
        typeof (x as WatchItem).name === "string" &&
        typeof (x as WatchItem).weekStart === "string",
    );
  } catch {
    return [];
  }
}

export function writeWatch(items: WatchItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WATCH_KEY, JSON.stringify(items));
  } catch {
    /* 저장소가 막힌 브라우저(시크릿 모드 등)에서는 조용히 무시한다. */
  }
  window.dispatchEvent(new Event(WATCH_EVENT));
}

export function formatViewsKo(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  return `${n.toLocaleString("ko-KR")}회`;
}

export function gapTextKo(gap: number | null | undefined): string {
  if (gap === null || gap === undefined) return "–";
  if (gap > 0) return `+${gap}계단`;
  if (gap < 0) return `−${Math.abs(gap)}계단`;
  return "0계단";
}

/** 실측 숫자만으로 만드는 콘텐츠 제목 3안(카드·행 확장에서 원클릭 복사). */
export function buildTitles(d: RowActionData): string[] {
  const views = formatViewsKo(d.totalViews);
  const counter = d.counterName ? `·${d.counterName}` : "";
  const pub = d.publicRank ?? "–";
  const gap = d.gap;
  if (gap === null || gap === undefined) {
    return [
      `${d.name} — AI ${d.aiRank}위, 위키 문서가 없어 조회수 집계 제외`,
      `${d.categoryName} AI 추천 ${d.aiRank}위 ${d.name} — 사람들 관심은 확인 불가`,
      `${d.name}: GenRank AI ${d.aiRank}위 · 한국어 위키 문서 미연결`,
    ];
  }
  if (gap > 0) {
    return [
      `AI는 ${d.aiRank}위라는데 실제 조회수는 ${views}? ${d.name}${counter} 데이터 비교`,
      `${d.categoryName} AI ${d.aiRank}위 ${d.name}, 사람들이 찾은 순위는 ${pub}위 — 격차 ${gapTextKo(gap)}`,
      `AI만 미는 거품? ${d.name}, 위키 30일 ${views} vs AI ${d.aiRank}위`,
    ];
  }
  if (gap < 0) {
    return [
      `AI는 ${d.aiRank}위인데 실제 조회수는 ${views}? ${d.name}${counter} 데이터 비교`,
      `${d.categoryName} AI ${d.aiRank}위 ${d.name}, 사람들은 대중 ${pub}위로 더 찾았다 — 격차 ${gapTextKo(gap)}`,
      `AI가 놓친 ${d.categoryName} 보석 ${d.name} — 위키 30일 ${views} vs AI ${d.aiRank}위`,
    ];
  }
  return [
    `AI는 ${d.aiRank}위라는데 실제 조회수는 ${views}? ${d.name}${counter} 데이터 비교`,
    `${d.categoryName} AI ${d.aiRank}위 ${d.name}, 사람들은 ${pub}위 — 격차 ${gapTextKo(gap)}`,
    `${d.name}: 위키 30일 ${views} vs AI ${d.aiRank}위`,
  ];
}

/** RFC 5545 75옥텟 접기(UTF-8 바이트 기준, 이어지는 줄은 공백 1바이트 + 최대 74옥텟). */
function foldIcsLine(line: string): string {
  if (typeof TextEncoder === "undefined") return line;
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > 75) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n");
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/**
 * 다음 주 점검 일정(.ics) — nextBasisDate(예 2026-12-28) 09:00 KST = 00:00 UTC에 30분 일정,
 * 30분 전(-PT30M) 알림. 2026-53주 재측정 때 같은 항목의 변화를 확인하도록 안내한다.
 */
export function buildCheckIcs(d: RowActionData, nextBasisDate: string): string {
  const ymd = nextBasisDate.replace(/-/g, "");
  const uid = `genrank-bubble-${d.categoryKey}-${d.slug}-${ymd}@genrank-geo-rx.vercel.app`;
  const shareUrl = `https://genrank-geo-rx.vercel.app${d.sharePath}`;
  const summary = icsEscape(`AI 거품 판독기 다음 주 점검 — ${d.name} (${d.categoryName})`);
  const description = icsEscape(
    `${d.name} 다음 주 재측정 · 이번 주 ${d.weekIso}: AI ${d.aiRank}위 vs 대중 ${d.publicRank ?? "–"}위 (격차 ${gapTextKo(d.gap)}) · 위키 30일 ${formatViewsKo(d.totalViews)} · ${shareUrl}`,
  );
  const alarm = icsEscape(`30분 후 AI 거품 판독기 다음 주 점검 — ${d.name}`);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AI Bubble Detector//GenRank 2027 0197//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${ymd}T000000Z`,
    `DTSTART:${ymd}T000000Z`,
    `DTEND:${ymd}T003000Z`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `URL:${shareUrl}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${alarm}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}
