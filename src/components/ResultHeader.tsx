"use client";

import { LEVEL_LABELS, fmtDateKo, fmtPct, fmtScore, recommendationLabels } from "@/lib/labels";
import type { DiagnosisResponse } from "@/lib/types";
import { ArrowUpRightIcon, InfoIcon, RadarIcon, TrendingUpIcon, TargetIcon } from "./Icons";
import { Pill } from "./ui";

export default function ResultHeader({ data }: { data: DiagnosisResponse }) {
  const { category, brand, meta, rankings, blankChannel, citations, channels } = data;
  const myChannelRates = channels.filter((channel) => channel.myMentions > 0);
  const topType = citations.types.find((type) => type.responses > 0) ?? null;
  const topDomain = citations.domains[0] ?? null;
  const rec = blankChannel ? recommendationLabels(blankChannel.recommendationKind) : null;

  return (
    <section className="print-break-inside-avoid overflow-hidden rounded-3xl bg-slate-950 text-white shadow-2xl shadow-slate-900/25">
      <div
        className="relative p-6 sm:p-8"
        style={{
          backgroundImage:
            "radial-gradient(1200px 400px at 100% -10%, rgba(99,102,241,0.55), transparent 60%), radial-gradient(700px 300px at -10% 110%, rgba(217,70,239,0.35), transparent 60%)",
        }}
      >
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white ring-1 ring-inset ring-white/20">
            {category.name} <span className="text-white/50">· {LEVEL_LABELS[category.level] ?? "업종"}</span>
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 font-medium text-white/80 ring-1 ring-inset ring-white/15">
            {fmtDateKo(meta.weekStart)} 주간 · 방법론 v{meta.methodologyVersion}
          </span>
          {meta.snapshot ? (
            <span className="rounded-full bg-amber-400/15 px-2.5 py-1 font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/30">
              예시 스냅샷 · {fmtDateKo((meta.capturedAt ?? meta.weekStart).slice(0, 10))} 캡처
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> 실시간 API 진단
            </span>
          )}
          <a
            href={data.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white/85 ring-1 ring-inset ring-white/20 transition hover:bg-white/20"
          >
            출처: GenRank.com <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        </div>

        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200/80">AI 1위 탈환 처방전</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{brand.name}</h1>
              {brand.rank !== null ? (
                <span className="inline-flex items-center gap-1 rounded-xl bg-indigo-500/25 px-3 py-1.5 text-sm font-extrabold text-indigo-100 ring-1 ring-inset ring-indigo-300/40">
                  <TrendingUpIcon className="h-4 w-4" /> 이 업종 {brand.rank}위
                  {brand.score !== null ? <span className="font-semibold text-indigo-200">· {fmtScore(brand.score)}점</span> : null}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-3 py-1.5 text-sm font-extrabold text-rose-100 ring-1 ring-inset ring-rose-300/40">
                  이 업종 미순위
                </span>
              )}
              {brand.url && (
                <a
                  href={brand.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-indigo-200 underline-offset-4 hover:underline"
                >
                  GenRank 브랜드 페이지 ↗
                </a>
              )}
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-white/65">
              <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{brand.note}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            <a
              href="#section-1"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              <TargetIcon className="h-3.5 w-3.5" /> ① 사각지대 진단
            </a>
            <a
              href="#section-2"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              <RadarIcon className="h-3.5 w-3.5" /> ② 인용 출처 X-Ray
            </a>
            <a
              href="#section-3"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-900 transition hover:bg-indigo-50"
            >
              ⚡ ③ 오늘의 처방전
            </a>
            <a
              href="#section-4"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              🔗 ④ 복사·공유
            </a>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[11px] font-semibold leading-snug text-white/55">업종 1위 브랜드</p>
            <p className="mt-1 break-keep text-base font-extrabold leading-snug sm:text-lg">{rankings.leader?.name ?? "–"}</p>
            <p className="mt-0.5 text-xs text-white/60 tnum">
              {rankings.leader ? `${fmtScore(rankings.leader.score)}점 · 1위 격차 0` : "순위 데이터 없음"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[11px] font-semibold leading-snug text-white/55">내 브랜드 순위</p>
            <p className="mt-1 break-keep text-base font-extrabold leading-snug sm:text-lg">
              {brand.rank !== null ? `${brand.rank}위 / ${rankings.total}개` : "미순위"}
            </p>
            <p className="mt-0.5 text-xs text-white/60 tnum">
              {rankings.leader && brand.score !== null
                ? `1위 대비 −${fmtScore(rankings.leader.score - brand.score)}점`
                : `6개 AI 채널 중 언급 ${myChannelRates.length}곳`}
            </p>
          </div>
          <div className="rounded-2xl bg-indigo-500/20 p-4 ring-1 ring-inset ring-indigo-300/30">
            <p className="text-[11px] font-semibold leading-snug text-indigo-100/70">{rec?.statLabel ?? "가장 먼저 공략할 빈틈 AI 채널"}</p>
            <p className="mt-1 break-keep text-base font-extrabold leading-snug sm:text-lg">{blankChannel?.short ?? "–"}</p>
            <p className="mt-0.5 text-xs text-indigo-100/75 tnum">
              {blankChannel
                ? blankChannel.recommendationKind === "gap"
                  ? `가중치 ${blankChannel.weightPct}% · 1위 격차 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p`
                  : blankChannel.recommendationKind === "defend"
                    ? `가중치 ${blankChannel.weightPct}% · 리드 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p`
                    : `가중치 ${blankChannel.weightPct}% · 빈틈 지수 ${blankChannel.opportunityScore}/100`
                : "채널 데이터 없음"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[11px] font-semibold leading-snug text-white/55">AI 최다 인용 유형</p>
            <p className="mt-1 break-keep text-base font-extrabold leading-snug sm:text-lg">{topType ? topType.label : "–"}</p>
            <p className="mt-0.5 text-xs leading-snug text-white/60 tnum">
              {topType ? `비중 ${fmtPct(topType.share)}${topDomain ? ` · 최다 도메인 ${topDomain.domain}` : ""}` : "인용 데이터 없음"}
            </p>
          </div>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-white/45">
          {data.source.note} · 이 리포트의 수치와 처방은 GenRank 데이터를 규칙 기반으로 분석해 자동 생성했습니다. ·{" "}
          <Pill className="bg-white/10 text-white/70 ring-white/15">GenRank 공모전 개발 트랙 · 0197</Pill>
        </p>
      </div>
    </section>
  );
}
