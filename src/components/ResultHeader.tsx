"use client";

import { LEVEL_LABELS, fmtScore } from "@/lib/labels";
import type { PatchApiResponse } from "@/lib/types";
import { measurementWeek } from "@/lib/week";
import { ArrowUpRightIcon, InfoIcon, LayersIcon, TrendingUpIcon } from "./Icons";
import { gradeStyle } from "./PatchScoreSection";
import { Pill } from "./ui";

export default function ResultHeader({ data }: { data: PatchApiResponse }) {
  const { diagnosis, patch } = data;
  const { category, brand, meta, rankings, blankChannel, citations, channels } = diagnosis;
  const week = measurementWeek(meta.weekStart);
  const myChannelRates = channels.filter((channel) => channel.myMentions > 0);
  const topType = citations.types.find((type) => type.responses > 0) ?? null;
  const topDomain = citations.domains[0] ?? null;
  const gradeStyleNow = gradeStyle(patch.score.grade);
  const gradeStyleAfter = gradeStyle(patch.simulation.after.grade);
  const missingCount = patch.questionCoverage.missing.length;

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
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-400/25 px-2.5 py-1 font-extrabold text-indigo-100 ring-1 ring-inset ring-indigo-300/40">
            GenRank 측정 주차 {week ? week.short : meta.weekStart}
          </span>
          {meta.snapshot ? (
            <span className="rounded-full bg-amber-400/15 px-2.5 py-1 font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/30">
              예시 스냅샷 · {meta.capturedAt ? meta.capturedAt.slice(0, 10) : meta.weekStart} 캡처
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> 실시간 API 진단
            </span>
          )}
          <a
            href={diagnosis.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-white/85 ring-1 ring-inset ring-white/20 transition hover:bg-white/20"
          >
            출처: GenRank.com <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        </div>

        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200/80">GEO Patch Studio · AI 인용 패치 리포트</p>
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
              <span>
                {brand.note}{" "}
                {week
                  ? `· 측정 주차 ${week.isoLabel} (${week.basisDate} 기준, API week_start ${meta.weekStart}, 측정 주간 ${week.rangeLabel}) · 방법론 v${meta.methodologyVersion}`
                  : `· 방법론 v${meta.methodologyVersion}`}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            <a
              href="#section-score"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-900 transition hover:bg-indigo-50"
            >
              ⚡ ① 적합도 채점
            </a>
            <a
              href="#section-gaps"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              🎯 ② 누락 질문·구조 갭
            </a>
            <a
              href="#section-patch"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              <LayersIcon className="h-3.5 w-3.5" /> ③ 패치
            </a>
            <a
              href="#section-sim"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              📊 ④ 전/후 시뮬레이션
            </a>
            <a
              href="#section-1"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/20"
            >
              🔎 ⑤ 경쟁 참고
            </a>
          </div>
        </div>

        {/* 점수 비교 */}
        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[11px] font-semibold leading-snug text-white/60">지금 초안 AI 인용 적합도</p>
            <p className="mt-1 flex items-baseline gap-1.5 text-2xl font-black leading-none sm:text-3xl">
              {patch.score.total}
              <span className="text-xs font-bold text-white/60">/100점</span>
              <span className={`inline-flex h-6 items-center rounded-md px-1.5 text-sm font-black ring-1 ring-inset ${gradeStyleNow.darkBadge}`}>
                {patch.score.grade}
              </span>
            </p>
            <p className="mt-1.5 text-xs font-semibold text-white/75">{patch.score.gradeLabel}</p>
          </div>
          <div className="rounded-2xl bg-indigo-500/25 p-4 ring-1 ring-inset ring-indigo-300/40">
            <p className="text-[11px] font-semibold leading-snug text-indigo-100/80">패치 후 예상 점수</p>
            <p className="mt-1 flex items-baseline gap-1.5 text-2xl font-black leading-none sm:text-3xl">
              {patch.simulation.after.total}
              <span className="text-xs font-bold text-indigo-100/70">/100점</span>
              <span className={`inline-flex h-6 items-center rounded-md px-1.5 text-sm font-black ring-1 ring-inset ${gradeStyleAfter.darkBadge}`}>{patch.simulation.after.grade}</span>
            </p>
            <p className="mt-1.5 text-xs font-semibold text-indigo-100/80">
              +{patch.simulation.gain}점 상승 예상 · {patch.simulation.after.gradeLabel}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[11px] font-semibold leading-snug text-white/55">실제 AI 질문 커버리지</p>
            <p className="mt-1 text-2xl font-black leading-none sm:text-3xl tnum">
              {patch.questionCoverage.covered}
              <span className="text-sm font-bold text-white/50"> / {patch.questionCoverage.total}개</span>
            </p>
            <p className="mt-1.5 text-xs font-semibold text-white/70">
              누락 질문 {missingCount}개 → 패치 FAQ에 반영
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
            <p className="text-[11px] font-semibold leading-snug text-white/55">AI 선호 출처 유형 구조 적합도</p>
            <p className="mt-1 text-2xl font-black leading-none sm:text-3xl tnum">
              {patch.typeFit.fitPct}
              <span className="text-sm font-bold text-white/50">%</span>
            </p>
            <p className="mt-1.5 text-xs leading-snug text-white/70">
              최다 인용 유형 {topType ? `${topType.label} ${Math.round(topType.share * 100)}%` : "–"}
              {topDomain ? ` · ${topDomain.domain}` : ""}
            </p>
          </div>
        </div>

        <p className="mt-4 break-keep rounded-2xl bg-white/[0.06] px-4 py-3 text-xs font-semibold leading-relaxed text-white/80 ring-1 ring-inset ring-white/10">
          {patch.score.verdict}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] leading-relaxed text-white/45">
          <span>{diagnosis.source.note}</span>
          <span>·</span>
          <span>초안 {patch.draftChars.toLocaleString("ko-KR")}자 · {patch.contentType}</span>
          <span>·</span>
          <span>{myChannelRates.length}개 AI 채널 언급 관측</span>
          <Pill className="bg-white/10 text-white/70 ring-white/15">GenRank 공모전 개발 트랙 · 0197</Pill>
        </div>

        {blankChannel && (
          <p className="mt-2 text-[11px] leading-relaxed text-white/40">
            경쟁 환경 참고: 가장 먼저 공략할 AI 채널 <b className="text-white/70">{blankChannel.short}</b> · 업종 1위{" "}
            <b className="text-white/70">{rankings.leader?.name ?? "–"}</b>
          </p>
        )}
      </div>
    </section>
  );
}
