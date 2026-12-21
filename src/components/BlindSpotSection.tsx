"use client";

import {
  CHANNEL_STATUS_META,
  clamp,
  fmtDateKo,
  fmtInt,
  fmtPct,
  fmtScore,
  recommendationLabels,
  withAlpha,
} from "@/lib/labels";
import { genrankCategoryUrl, genrankEntityUrl, genrankWeekUrl } from "@/lib/links";
import type { DiagnosisResponse } from "@/lib/types";
import { summarizeWeeklyChange } from "@/lib/weekly";
import { SparklesIcon, TargetIcon } from "./Icons";
import { Pill, SectionHeading, cn } from "./ui";

export default function BlindSpotSection({ data }: { data: DiagnosisResponse }) {
  const { channels, blankChannel, rankings, matrix, brand, meta } = data;
  const weekly = summarizeWeeklyChange(data);
  const rec = blankChannel ? recommendationLabels(blankChannel.recommendationKind) : null;

  const recKind = blankChannel?.recommendationKind ?? "blind";
  const metricTitle =
    recKind === "gap"
      ? "채널별 1위 격차 지수 = 가중치 × (1위 점유율 − 내 점유율) 순위"
      : recKind === "defend"
        ? "채널별 리드 지수 = 가중치 × (내 점유율 − 1위 점유율) 순위"
        : "채널별 빈틈 지수 = 가중치 × (1 − 1위 점유율) 순위";
  const rawMetric = channels.map((channel) => {
    if (recKind === "gap") return { channel, value: channel.weightPct * Math.max(channel.leaderRate - channel.myRate, 0) };
    if (recKind === "defend") return { channel, value: channel.weightPct * Math.max(channel.myRate - channel.leaderRate, 0) };
    return { channel, value: channel.opportunityScore };
  });
  const maxMetric = Math.max(1, ...rawMetric.map((entry) => entry.value));
  const metricRows = rawMetric
    .map((entry) => ({
      channel: entry.channel,
      score: recKind === "blind" ? Math.round(entry.value) : Math.round((entry.value / maxMetric) * 100),
    }))
    .sort((a, b) => b.score - a.score);

  const maxRateByModel = new Map<string, number>();
  for (const surface of matrix.surfaces) {
    let max = 0;
    for (const row of matrix.rows) {
      const cell = row.cells.find((c) => c.model_id === surface.model_id);
      if (cell && cell.trials > 0) max = Math.max(max, cell.mentions / cell.trials);
    }
    maxRateByModel.set(surface.model_id, max || 1);
  }

  return (
    <section id="section-1" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="A"
        title="경쟁 환경 참고 — 6개 AI 사각지대 진단"
        subtitle="ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭에서 1위 브랜드와 내 브랜드의 점유율을 나란히 비교하고, 가장 먼저 뚫을 '빈틈 AI 채널'을 찾습니다. (경쟁 환경 참고 근거)"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">이 데이터의 GenRank 출처</span>
        <a href={genrankCategoryUrl(data.category.key)} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          {data.category.name} 업종 순위 페이지 ↗
        </a>
        {genrankWeekUrl(meta.weekStart, data.category.key) && (
          <a href={genrankWeekUrl(meta.weekStart, data.category.key) ?? "#"} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            {fmtDateKo(meta.weekStart)} 측정 주차 에디션 ↗
          </a>
        )}
        {brand.slug && (
          <a href={genrankEntityUrl(brand.slug)} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            {brand.name} 브랜드 페이지 ↗
          </a>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* 업종 순위 Top 10 */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">업종 순위 Top 10</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">1위 대비 점수 격차 · 전체 {fmtInt(rankings.total)}개 브랜드</p>
            </div>
            <Pill className="bg-orange-50 text-orange-700 ring-orange-200">{fmtDateKo(meta.weekStart)} 기준</Pill>
          </div>
          <p className="border-y border-slate-100 bg-stone-50/70 px-5 py-2 text-[10.5px] font-semibold leading-relaxed text-stone-700">
            {weekly.detailLine}
          </p>
          <ol className="divide-y divide-slate-50 px-2 py-1.5">
            {rankings.rows.slice(0, 10).map((row) => {
              const rankMove = row.previousRank !== null ? row.previousRank - row.rank : null;
              return (
                <li
                  key={row.id}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2",
                    row.isMe && "bg-stone-50 ring-1 ring-inset ring-stone-200",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold tnum",
                      row.rank === 1
                        ? "bg-amber-100 text-amber-800"
                        : row.rank === 2
                          ? "bg-slate-200 text-slate-700"
                          : row.rank === 3
                            ? "bg-orange-100 text-orange-800"
                            : "bg-slate-100 text-slate-500",
                    )}
                  >
                    {row.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold text-slate-800">
                      {row.name}
                      {row.isMe && <span className="ml-1 text-[10px] font-extrabold text-stone-600">내 브랜드</span>}
                    </p>
                    <p className="text-[10px] text-slate-400 tnum">
                      {fmtScore(row.score)}점
                      {row.rank > 1 && ` · 1위 대비 −${fmtScore(row.scoreGap)}점 (${fmtPct(row.relativeScore)})`}
                    </p>
                    <p className="text-[10px] text-slate-400 tnum">
                      {row.previousRank === null
                        ? "전주 순위권 밖 → 신규 진입"
                        : row.previousRank === row.rank
                          ? `전주 ${row.previousRank}위 → 변동 없음`
                          : `전주 ${row.previousRank}위 → ${row.rank}위 (${row.previousRank > row.rank ? `▲${row.previousRank - row.rank}` : `▼${row.rank - row.previousRank}`})`}
                    </p>
                  </div>
                  {rankMove !== null && rankMove !== 0 && (
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tnum",
                        rankMove > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-500",
                      )}
                    >
                      {rankMove > 0 ? "▲" : "▼"}
                      {Math.abs(rankMove)}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          {brand.rank !== null && brand.rank > 10 && (
            <div className="border-t border-slate-100 bg-stone-50/60 px-5 py-3 text-[11px] font-semibold text-stone-700">
              내 브랜드: {brand.rank}위{brand.score !== null ? ` · ${fmtScore(brand.score)}점` : ""} · {weekly.brandLine}
            </div>
          )}
          {rankings.rows.length === 0 && (
            <p className="px-5 py-8 text-center text-xs text-slate-400">순위 데이터가 없습니다.</p>
          )}
        </div>

        {/* 빈틈 AI 채널 추천 */}
        <div className="relative overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-5 lg:col-span-2">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-200/40 blur-2xl" />
          {blankChannel ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm">
                  <SparklesIcon className="h-3.5 w-3.5" /> {rec?.pill ?? "가장 먼저 공략할 빈틈 AI 채널"}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  가중치 {blankChannel.weightPct}% · {blankChannel.recommendationKind === "gap" ? `1위 격차 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p` : blankChannel.recommendationKind === "defend" ? `리드 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p` : `빈틈 지수 ${blankChannel.opportunityScore}/100`}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-1">
                <h3 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  {blankChannel.short}
                </h3>
                <p className="text-sm font-semibold text-slate-600">
                  1위 점유율 <span className="tnum">{fmtPct(blankChannel.leaderRate)}</span> ({blankChannel.leaderMentions}/
                  {blankChannel.trials}회) · 내 브랜드 <span className="tnum">{fmtPct(blankChannel.myRate)}</span> (
                  {blankChannel.myMentions}/{blankChannel.trials}회)
                </p>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                {blankChannel.recommendationKind === "blind"
                  ? blankChannel.leaderRate === 0
                    ? `이 채널에서는 1위 ${rankings.leader?.name ?? "브랜드"}조차 아직 언급되지 않았습니다. 첫 번째로 사실 기반 콘텐츠를 올리는 브랜드가 AI 답변의 기준이 됩니다.`
                    : `가중치 ${blankChannel.weightPct}% 대비 1위 ${rankings.leader?.name ?? "브랜드"}의 점유율이 ${fmtPct(blankChannel.leaderRate)}로 얇고, ${brand.name}은(는) ${blankChannel.myMentions}건에 머뭅니다. 여기서 첫 언급을 만들면 가장 적은 노력으로 6개 AI 중 한 곳을 선점할 수 있습니다.`
                  : blankChannel.recommendationKind === "gap"
                    ? `가중치 ${blankChannel.weightPct}%에서 1위 ${rankings.leader?.name ?? "브랜드"}의 점유율 ${fmtPct(blankChannel.leaderRate)} vs ${brand.name} ${fmtPct(blankChannel.myRate)} — 격차 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p가 가중치 대비 6개 채널 중 가장 큽니다. 여기서 점유율을 먼저 올리면 종합 순위가 가장 빨리 움직입니다.`
                    : `${brand.name}이(가) 이 채널에서 이미 1위 ${rankings.leader?.name ?? "브랜드"}보다 앞서 있습니다(내 브랜드 ${fmtPct(blankChannel.myRate)} vs 1위 ${fmtPct(blankChannel.leaderRate)}). 가중치가 높은 만큼 공식 정보 최신화와 추가 발행으로 방어하세요.`}
              </p>

              <div className="mt-4">
                <p className="text-[11px] font-bold text-slate-500">{metricTitle}</p>
                <div className="mt-2 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                  {metricRows.map((row, index) => (
                    <div key={row.channel.model_id} className="flex items-center gap-2">
                      <span className="w-4 shrink-0 text-[10px] font-bold text-slate-400 tnum">{index + 1}</span>
                      <span className="w-24 shrink-0 truncate text-xs font-semibold text-slate-700">
                        {row.channel.short}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200/70">
                        <div
                          className={cn("h-full rounded-full", row.channel.isBlank ? "bg-amber-500" : "bg-orange-400")}
                          style={{ width: `${clamp(row.score, 3, 100)}%` }}
                        />
                      </div>
                      <span className="w-8 shrink-0 text-right text-[11px] font-bold text-slate-600 tnum">
                        {row.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-white/70 bg-white/70 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
                <p className="font-extrabold text-slate-700">이렇게 골랐어요</p>
                <ul className="mt-1.5 space-y-1">
                  <li>· <b className="text-slate-600">1순위</b>: 내 브랜드 언급이 0건인 채널 중 가중치 × (1 − 1위 점유율)이 가장 큰 곳</li>
                  <li>· <b className="text-slate-600">모든 채널에 언급이 있으면</b>: 가중치 × 1위 격차가 가장 큰 채널</li>
                  <li>· <b className="text-slate-600">이미 1위면</b>: 가중치가 높은 채널의 공식 정보 최신화로 방어</li>
                </ul>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">채널 데이터가 없어 빈틈 채널을 계산하지 못했습니다.</p>
          )}
        </div>
      </div>

      {/* 6개 채널 카드 */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {channels.map((channel) => {
          const statusMeta = CHANNEL_STATUS_META[channel.status];
          return (
            <article
              key={channel.model_id}
              className={cn(
                "relative rounded-2xl border bg-white p-5",
                channel.isBlank
                  ? "border-amber-300 shadow-lg shadow-amber-100/70 ring-2 ring-amber-200"
                  : "border-slate-200/90 shadow-sm",
              )}
            >
              {channel.isBlank && (
                <span className="absolute -top-2.5 left-4 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                  <TargetIcon className="h-3 w-3" /> {rec?.cardBadge ?? "빈틈 채널 추천"}
                </span>
              )}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: channel.color }} />
                    <h3 className="truncate text-sm font-extrabold text-slate-900">{channel.short}</h3>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {channel.detail} · 가중치 {channel.weightPct}%
                  </p>
                </div>
                <Pill className={statusMeta.badgeClass}>{statusMeta.label}</Pill>
              </div>

              <div className="mt-3.5 flex items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-slate-400">내 브랜드 점유율</p>
                  <p className="text-2xl font-black leading-7 tnum text-slate-900">{fmtPct(channel.myRate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-slate-400">1위 점유율</p>
                  <p className="text-base font-extrabold leading-6 tnum text-slate-600">{fmtPct(channel.leaderRate)}</p>
                </div>
              </div>

              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-7 shrink-0 text-[10px] font-bold text-slate-400">1위</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-400"
                      style={{ width: `${clamp(channel.leaderRate * 100, channel.leaderRate > 0 ? 4 : 0, 100)}%` }}
                    />
                  </div>
                  <span className="w-14 shrink-0 text-right text-[10px] font-semibold text-slate-500 tnum">
                    {channel.leaderMentions}/{channel.trials}회
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-7 shrink-0 text-[10px] font-bold text-slate-400">나</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${clamp(channel.myRate * 100, channel.myRate > 0 ? 4 : 0, 100)}%`,
                        backgroundColor: channel.myMentions > 0 ? channel.color : "transparent",
                      }}
                    />
                  </div>
                  <span className="w-14 shrink-0 text-right text-[10px] font-semibold text-slate-500 tnum">
                    {channel.myMentions}/{channel.trials}회
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                <span className="font-bold text-slate-700">
                  1위 대비 {channel.relative >= 2 ? "1위 초과" : `${Math.round(channel.relative * 100)}%`}
                </span>
                <span className="text-slate-400 tnum">
                  격차 {Math.round(Math.abs(channel.gapPp))}%p · 빈틈 {channel.opportunityScore}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{channel.insight}</p>
            </article>
          );
        })}
      </div>

      {/* 언급 매트릭스 */}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">6개 AI 언급 매트릭스 — 상위 10개 브랜드 + 내 브랜드</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              최근 4주 누적({fmtDateKo(matrix.window.from_week)} ~ {fmtDateKo(matrix.window.to_week)}) · 셀 = 언급 횟수 / 측정 횟수 ·
              점유율 = 언급 ÷ 측정
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-stone-200 ring-1 ring-stone-300" /> 내 브랜드
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 ring-1 ring-amber-300" /> 핀 고정(10위 밖)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="bg-slate-50/80">
                <th className="sticky left-0 z-10 border-b border-slate-100 bg-slate-50/95 px-4 py-2.5 text-left text-[11px] font-bold text-slate-500">
                  순위 · 브랜드
                </th>
                {matrix.surfaces.map((surface) => (
                  <th key={surface.model_id} className="border-b border-slate-100 px-2 py-2.5 text-center align-bottom">
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: surface.color }} />
                      {surface.short}
                    </div>
                    <div className="mt-0.5 text-[10px] font-medium text-slate-400">가중치 {surface.weightPct}%</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row) => (
                <tr
                  key={`${row.id ?? row.name}-${row.rank ?? "unranked"}`}
                  className={cn(
                    row.isMe
                      ? "bg-stone-50/60"
                      : row.pinned
                        ? "bg-amber-50/50"
                        : "transition hover:bg-slate-50/60",
                  )}
                >
                  <td
                    className={cn(
                      "sticky left-0 z-10 border-b border-slate-50 px-4 py-2.5",
                      row.isMe ? "bg-stone-50" : row.pinned ? "bg-amber-50" : "bg-white",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex h-5 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold tnum",
                          row.isMe ? "bg-stone-600 text-white" : "bg-slate-100 text-slate-500",
                        )}
                      >
                        {row.rank ?? "—"}
                      </span>
                      <span className="max-w-[170px] truncate text-[12px] font-bold text-slate-800">{row.name}</span>
                      {row.isMe && (
                        <span className="shrink-0 rounded-full bg-stone-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          내 브랜드{row.synthetic ? " · 미순위" : ""}
                        </span>
                      )}
                      {row.pinned && !row.isMe && (
                        <span className="shrink-0 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          PIN
                        </span>
                      )}
                      {row.pinned && row.isMe && !row.synthetic && (
                        <span className="shrink-0 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          PIN
                        </span>
                      )}
                    </div>
                  </td>
                  {matrix.surfaces.map((surface) => {
                    const cell = row.cells.find((c) => c.model_id === surface.model_id);
                    const trials = cell?.trials ?? 0;
                    const mentions = cell?.mentions ?? 0;
                    const rate = trials > 0 ? mentions / trials : 0;
                    const maxRate = maxRateByModel.get(surface.model_id) ?? 1;
                    const intensity = rate > 0 ? 0.1 + 0.42 * clamp(rate / maxRate, 0, 1) : 0;
                    return (
                      <td
                        key={surface.model_id}
                        className="border-b border-slate-50 px-2 py-2 text-center tnum"
                        style={{ backgroundColor: intensity > 0 ? withAlpha(surface.color, intensity) : undefined }}
                      >
                        <div className="text-[12px] font-extrabold text-slate-800">{fmtPct(rate)}</div>
                        <div className="text-[10px] font-medium text-slate-500/80">
                          {mentions}/{trials}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-5 py-3 text-[11px] leading-relaxed text-slate-400">
          출처: <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-500 underline-offset-2 hover:underline">GenRank.com</a>{" "}
          카테고리 매트릭스 API v2 · 각 셀의 앞 숫자는 브랜드 언급 횟수, 뒤 숫자는 해당 AI 채널에서 측정된 답변 수입니다.
        </div>
      </div>
    </section>
  );
}
