import type { DiagnosisResponse } from "./types";
import { measurementWeek } from "./week";

/**
 * GenRank 측정 주차(week_start)를 전주(previous_week)와 나란히 읽어
 * 순위 변동·1위 유지 여부·내 브랜드 변화·6개 AI 채널 차이를 한 줄로 요약한다.
 * (데이터: rankings의 previous_rank, meta.previousWeek, channels)
 */
export interface WeeklyMover {
  name: string;
  from: number;
  to: number;
  delta: number;
}

export interface WeeklyChangeSummary {
  hasData: boolean;
  currentWeek: string;
  previousWeek: string | null;
  currentLabel: string;
  previousLabel: string | null;
  scope: number;
  risers: number;
  fallers: number;
  unchanged: number;
  newEntrants: number;
  topRiser: WeeklyMover | null;
  topFaller: WeeklyMover | null;
  leaderChanged: boolean;
  leaderName: string | null;
  leaderPreviousRank: number | null;
  /** 전주 대비 상세 한 줄 */
  detailLine: string;
  /** 전주 대비 짧은 한 줄 (칩·헤더용) */
  shortLine: string;
  /** 내 브랜드의 전주 → 이번 주 순위 */
  brandLine: string;
  /** 6개 AI 채널 중 1위 언급률 최고 채널과 가장 빈틈 큰 채널 */
  channelLine: string | null;
  channelLineShort: string | null;
  channelTop: { short: string; leaderRatePct: number; weightPct: number } | null;
  channelBlank: { short: string; leaderRatePct: number; weightPct: number } | null;
}

function pct1(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function summarizeWeeklyChange(diagnosis: DiagnosisResponse): WeeklyChangeSummary {
  const rows = diagnosis.rankings.rows;
  const currentWeek = diagnosis.meta.weekStart;
  const previousWeekRaw = diagnosis.meta.previousWeek?.trim() ? diagnosis.meta.previousWeek.trim() : null;
  const current = measurementWeek(currentWeek);
  const previous = measurementWeek(previousWeekRaw);
  const currentLabel = current ? current.isoLabel : currentWeek || "이번 주";
  const previousLabel = previous ? previous.isoLabel : previousWeekRaw;

  const moved = rows
    .filter((row) => row.previousRank !== null)
    .map((row) => ({ row, delta: (row.previousRank as number) - row.rank }));
  const risers = moved.filter((entry) => entry.delta > 0);
  const fallers = moved.filter((entry) => entry.delta < 0);
  const unchanged = moved.filter((entry) => entry.delta === 0).length;
  const newEntrants = rows.filter((row) => row.previousRank === null).length;

  const bestRiser = [...risers].sort((a, b) => b.delta - a.delta || a.row.rank - b.row.rank)[0] ?? null;
  const worstFaller = [...fallers].sort((a, b) => a.delta - b.delta || a.row.rank - b.row.rank)[0] ?? null;
  const topRiser: WeeklyMover | null = bestRiser
    ? { name: bestRiser.row.name, from: bestRiser.row.previousRank as number, to: bestRiser.row.rank, delta: bestRiser.delta }
    : null;
  const topFaller: WeeklyMover | null = worstFaller
    ? { name: worstFaller.row.name, from: worstFaller.row.previousRank as number, to: worstFaller.row.rank, delta: worstFaller.delta }
    : null;

  const leader = rows.find((row) => row.rank === 1) ?? null;
  const leaderChanged = Boolean(leader && leader.previousRank !== null && leader.previousRank !== 1);

  const hasData = rows.length > 0 && previousWeekRaw !== null && moved.length > 0;

  let detailLine: string;
  let shortLine: string;
  if (hasData) {
    const parts: string[] = [
      `전주(${previousLabel}) 대비 Top ${rows.length}: ▲${risers.length} 상승 · ▼${fallers.length} 하락${unchanged > 0 ? ` · 변동 없음 ${unchanged}` : ""}${newEntrants > 0 ? ` · 신규 ${newEntrants}` : ""}`,
    ];
    if (topRiser) parts.push(`최다 상승 ${topRiser.name} ${topRiser.from}→${topRiser.to}위(▲${topRiser.delta})`);
    if (topFaller) parts.push(`최다 하락 ${topFaller.name} ${topFaller.from}→${topFaller.to}위(▼${Math.abs(topFaller.delta)})`);
    if (leader) {
      parts.push(
        leaderChanged
          ? `1위 ${leader.name} (전주 ${leader.previousRank}위 → 1위)`
          : `1위 ${leader.name} 유지 (전주 ${leader.previousRank ?? 1}위)`,
      );
    }
    detailLine = parts.join(" · ");
    shortLine = `전주(${previousLabel}) 대비 ▲${risers.length} ▼${fallers.length}${topRiser ? ` · 최다 상승 ${topRiser.name} ▲${topRiser.delta}` : ""}`;
  } else if (rows.length > 0) {
    detailLine = `${currentLabel} 기준 Top ${rows.length} — 전주 순위 데이터가 없어 주간 변동은 다음 측정 주차부터 표시됩니다.`;
    shortLine = "전주 순위 데이터 없음";
  } else {
    detailLine = "순위 데이터가 없어 주간 변동을 계산할 수 없습니다.";
    shortLine = "주간 변동 데이터 없음";
  }

  /* 내 브랜드의 전주 → 이번 주 */
  const brand = diagnosis.brand;
  const myRow = rows.find((row) => row.isMe) ?? null;
  let brandLine: string;
  if (myRow) {
    const from = myRow.previousRank;
    const delta = from !== null ? from - myRow.rank : null;
    const move = from === null ? "신규 진입" : delta === 0 ? "변동 없음" : delta! > 0 ? `▲${delta}` : `▼${Math.abs(delta!)}`;
    brandLine = `내 브랜드 ${brand.name}: ${from !== null ? `전주 ${from}위` : "전주 순위권 밖"} → 이번 주 ${myRow.rank}위 (${move})`;
  } else if (brand.rank !== null) {
    brandLine = `내 브랜드 ${brand.name}: 이번 주 ${brand.rank}위 (상위 ${rows.length} 밖)`;
  } else {
    brandLine = `내 브랜드 ${brand.name}: 이번 주 미순위 (상위 ${rows.length} 밖)`;
  }

  /* 6개 AI 채널 차이 */
  let channelLine: string | null = null;
  let channelLineShort: string | null = null;
  let channelTop: WeeklyChangeSummary["channelTop"] = null;
  let channelBlank: WeeklyChangeSummary["channelBlank"] = null;
  if (diagnosis.channels.length > 0) {
    const top = [...diagnosis.channels].sort((a, b) => b.leaderRate - a.leaderRate || b.weightPct - a.weightPct)[0];
    const blank =
      diagnosis.blankChannel ??
      [...diagnosis.channels].sort((a, b) => b.opportunityScore - a.opportunityScore || b.weightPct - a.weightPct)[0];
    channelTop = { short: top.short, leaderRatePct: Math.round(top.leaderRate * 100), weightPct: top.weightPct };
    channelBlank = { short: blank.short, leaderRatePct: Math.round(blank.leaderRate * 100), weightPct: blank.weightPct };
    channelLine = `AI 채널 차이 — ${top.short} 1위 언급률 ${pct1(top.leaderRate)}(가중치 ${top.weightPct}%)로 최고 · ${blank.short} 1위 언급률 ${pct1(blank.leaderRate)}(가중치 ${blank.weightPct}%)로 빈틈 최대`;
    channelLineShort = `${top.short} ${pct1(top.leaderRate)} ↔ ${blank.short} ${pct1(blank.leaderRate)}`;
  }

  return {
    hasData,
    currentWeek,
    previousWeek: previousWeekRaw,
    currentLabel,
    previousLabel,
    scope: rows.length,
    risers: risers.length,
    fallers: fallers.length,
    unchanged,
    newEntrants,
    topRiser,
    topFaller,
    leaderChanged,
    leaderName: leader?.name ?? null,
    leaderPreviousRank: leader?.previousRank ?? null,
    detailLine,
    shortLine,
    brandLine,
    channelLine,
    channelLineShort,
    channelTop,
    channelBlank,
  };
}
