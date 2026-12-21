"use client";

import { LEVEL_LABELS, fmtScore } from "@/lib/labels";
import { genrankCategoryUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import { measurementWeek } from "@/lib/week";
import { summarizeWeeklyChange } from "@/lib/weekly";
import { ArrowUpRightIcon, InfoIcon, TrendingUpIcon } from "./Icons";
import { gradeStyle } from "./PatchScoreSection";
import { Pill } from "./ui";

export default function ResultHeader({ data }: { data: PatchApiResponse }) {
  const { diagnosis, patch } = data;
  const { category, brand, meta, rankings, blankChannel, citations, channels } = diagnosis;
  const week = measurementWeek(meta.weekStart);
  const weekUrl = genrankWeekUrl(meta.weekStart, category.key);
  const categoryUrl = genrankCategoryUrl(category.key);
  const myChannelRates = channels.filter((channel) => channel.myMentions > 0);
  const topType = citations.types.find((type) => type.responses > 0) ?? null;
  const topDomain = citations.domains[0] ?? null;
  const gradeStyleNow = gradeStyle(patch.score.grade);
  const gradeStyleAfter = gradeStyle(patch.simulation.after.grade);
  const missingCount = patch.questionCoverage.missing.length;
  const weekly = summarizeWeeklyChange(diagnosis);

  return (
    <section className="print-break-inside-avoid overflow-hidden rounded-xl border border-stone-900 bg-stone-900 text-stone-100">
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <a
            href={categoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-stone-600 px-2.5 py-1 font-semibold text-stone-100 hover:border-orange-400 hover:text-orange-200"
          >
            {category.name} <span className="text-stone-400">· {LEVEL_LABELS[category.level] ?? "업종"}</span>
            <ArrowUpRightIcon className="h-3 w-3" />
          </a>
          {weekUrl ? (
            <a
              href={weekUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-orange-700 px-2.5 py-1 font-extrabold text-white hover:bg-orange-600"
            >
              GenRank 측정 주차 {week ? week.short : meta.weekStart}
              <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          ) : (
            <span className="rounded-full bg-orange-700 px-2.5 py-1 font-extrabold text-white">GenRank 측정 주차 {meta.weekStart}</span>
          )}
          {meta.snapshot ? (
            <span className="rounded-full border border-stone-600 px-2.5 py-1 font-semibold text-stone-300">
              예시 스냅샷 · {meta.capturedAt ? meta.capturedAt.slice(0, 10) : meta.weekStart} 캡처
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/50 px-2.5 py-1 font-semibold text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 실시간 API 진단
            </span>
          )}
          <a
            href={diagnosis.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-stone-600 px-2.5 py-1 font-semibold text-stone-200 hover:border-orange-400 hover:text-orange-200"
          >
            출처: GenRank.com <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        </div>

        {/* 측정 주차 바로 옆에서 전주 대비 순위 변동과 AI 채널 차이 읽기 */}
        <div className="mt-3 border-l-2 border-orange-500 pl-3">
          <p className="break-keep text-[11px] font-semibold leading-relaxed text-stone-100">
            <span className="mr-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-300">주간 변화 읽기</span>
            {weekly.detailLine}
          </p>
          <p className="mt-1 break-keep text-[11px] font-semibold leading-relaxed text-stone-400">
            {weekly.brandLine}
            {weekly.channelLine ? ` · ${weekly.channelLine}` : ""}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-stone-400">GEO Patch Studio · AI 인용 패치 리포트</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="display-serif text-3xl font-black tracking-tight text-stone-50 sm:text-4xl">{brand.name}</h1>
              {brand.rank !== null ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-orange-700 px-2.5 py-1 text-sm font-extrabold text-white">
                  <TrendingUpIcon className="h-4 w-4" /> 이 업종 {brand.rank}위
                  {brand.score !== null ? <span className="font-semibold text-orange-100">· {fmtScore(brand.score)}점</span> : null}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-stone-600 px-2.5 py-1 text-sm font-extrabold text-stone-200">이 업종 미순위</span>
              )}
              {brand.url && (
                <a href={brand.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-orange-200 underline decoration-orange-400 underline-offset-4 hover:text-orange-100">
                  GenRank 브랜드 페이지 ↗
                </a>
              )}
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-stone-300">
              <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {brand.note}{" "}
                {week
                  ? `· 측정 주차 ${week.isoLabel} (${week.basisDate} 기준, API week_start ${meta.weekStart}, 측정 주간 ${week.rangeLabel}) · 방법론 v${meta.methodologyVersion}`
                  : `· 방법론 v${meta.methodologyVersion}`}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11px] font-bold lg:justify-end">
            <a href="#section-score" className="text-stone-50 underline decoration-orange-400 underline-offset-4 hover:text-orange-200">01 적합도 채점</a>
            <a href="#section-gaps" className="text-stone-50 underline decoration-stone-600 underline-offset-4 hover:text-orange-200">02 갭</a>
            <a href="#section-patch" className="text-stone-50 underline decoration-stone-600 underline-offset-4 hover:text-orange-200">03 패치</a>
            <a href="#section-sim" className="text-stone-50 underline decoration-stone-600 underline-offset-4 hover:text-orange-200">04 시뮬레이션</a>
            <a href="#section-1" className="text-stone-50 underline decoration-stone-600 underline-offset-4 hover:text-orange-200">참고 근거</a>
          </div>
        </div>

        {/* 점수 원장(ledger) 한 줄 */}
        <div className="mt-7 grid gap-0 border border-stone-700 sm:grid-cols-2 lg:grid-cols-4">
          <div className="p-4 sm:border-r sm:border-stone-700">
            <p className="text-[11px] font-semibold leading-snug text-stone-400">지금 초안 AI 인용 적합도</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="display-serif text-3xl font-black leading-none text-stone-50 tnum">{patch.score.total}</span>
              <span className="text-xs font-bold text-stone-400">/100점</span>
              <span className={`inline-flex h-6 items-center rounded px-1.5 text-sm font-black ring-1 ring-inset ${gradeStyleNow.darkBadge}`}>{patch.score.grade}</span>
            </p>
            <p className="mt-1.5 text-xs font-semibold text-stone-300">{patch.score.gradeLabel}</p>
          </div>
          <div className="border-t border-stone-700 p-4 sm:border-r sm:border-t-0">
            <p className="text-[11px] font-semibold leading-snug text-stone-400">패치 후 예상 점수</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="display-serif text-3xl font-black leading-none text-orange-300 tnum">{patch.simulation.after.total}</span>
              <span className="text-xs font-bold text-stone-400">/100점</span>
              <span className={`inline-flex h-6 items-center rounded px-1.5 text-sm font-black ring-1 ring-inset ${gradeStyleAfter.darkBadge}`}>{patch.simulation.after.grade}</span>
            </p>
            <p className="mt-1.5 text-xs font-semibold text-orange-200">+{patch.simulation.gain}점 상승 예상 · {patch.simulation.after.gradeLabel}</p>
          </div>
          <div className="border-t border-stone-700 p-4 lg:border-r lg:border-t-0">
            <p className="text-[11px] font-semibold leading-snug text-stone-400">실제 AI 질문 커버리지</p>
            <p className="mt-1 text-3xl font-black leading-none text-stone-50 tnum">
              {patch.questionCoverage.covered}
              <span className="text-sm font-bold text-stone-400"> / {patch.questionCoverage.total}개</span>
            </p>
            <p className="mt-1.5 text-xs font-semibold text-stone-300">누락 질문 {missingCount}개 → 패치 FAQ에 반영</p>
          </div>
          <div className="border-t border-stone-700 p-4">
            <p className="text-[11px] font-semibold leading-snug text-stone-400">AI 선호 출처 유형 구조 적합도</p>
            <p className="mt-1 text-3xl font-black leading-none text-stone-50 tnum">
              {patch.typeFit.fitPct}
              <span className="text-sm font-bold text-stone-400">%</span>
            </p>
            <p className="mt-1.5 text-xs leading-snug text-stone-300">
              최다 인용 유형 {topType ? `${topType.label} ${Math.round(topType.share * 100)}%` : "–"}
              {topDomain ? ` · ${topDomain.domain}` : ""}
            </p>
          </div>
        </div>

        <p className="mt-4 break-keep border-l-2 border-orange-500 pl-3 text-xs font-semibold leading-relaxed text-stone-200">{patch.score.verdict}</p>

        {/* GenRank 딥링크 */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-stone-700 pt-3 text-[11px] text-stone-300">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">GenRank.com에서 이 데이터 보기</span>
          <a href={categoryUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-200 underline decoration-orange-400 underline-offset-2 hover:text-orange-100">
            {category.name} 업종 순위 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
          {weekUrl && (
            <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-200 underline decoration-orange-400 underline-offset-2 hover:text-orange-100">
              {week?.isoLabel ?? "측정 주차"} × {category.name} 에디션 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          )}
          <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-200 underline decoration-orange-400 underline-offset-2 hover:text-orange-100">
            AI 인용 출처 전체 순위 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
          {brand.url && (
            <a href={brand.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-200 underline decoration-orange-400 underline-offset-2 hover:text-orange-100">
              {brand.name} 브랜드 페이지 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] leading-relaxed text-stone-400">
          <span>{diagnosis.source.note}</span>
          <span>·</span>
          <span>초안 {patch.draftChars.toLocaleString("ko-KR")}자 · {patch.contentType}</span>
          <span>·</span>
          <span>{myChannelRates.length}개 AI 채널 언급 관측</span>
          <Pill className="bg-stone-800 text-stone-300 ring-stone-700">GenRank 공모전 개발 트랙 · 0197</Pill>
        </div>

        {blankChannel && (
          <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
            경쟁 환경 참고: 가장 먼저 공략할 AI 채널 <b className="text-stone-300">{blankChannel.short}</b> · 업종 1위{" "}
            <b className="text-stone-300">{rankings.leader?.name ?? "–"}</b>
          </p>
        )}
      </div>
    </section>
  );
}
