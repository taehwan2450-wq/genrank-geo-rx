"use client";

import { genrankCategoryUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse, PatchScoreSnapshot } from "@/lib/types";
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon, SparklesIcon } from "./Icons";
import { Pill, SectionHeading, cn } from "./ui";
import { gradeStyle } from "./PatchScoreSection";

const DIMENSION_LABELS: { key: keyof PatchScoreSnapshot["dimensions"]; label: string; max: number }[] = [
  { key: "questions", label: "질문 커버리지", max: 40 },
  { key: "sources", label: "AI 선호 출처 유형 구조", max: 30 },
  { key: "format", label: "발췌 친화 형식", max: 20 },
  { key: "facts", label: "브랜드·사실 명확성", max: 10 },
];

function ScoreColumn({
  label,
  snapshot,
  variant,
}: {
  label: string;
  snapshot: PatchScoreSnapshot;
  variant: "before" | "after";
}) {
  const style = gradeStyle(snapshot.grade);
  const pct = Math.max(2, Math.min(100, snapshot.total));
  return (
    <div
      className={cn(
        "rounded-3xl border p-5",
        variant === "after" ? "border-orange-300 bg-orange-50/60 shadow-lg shadow-orange-500/10" : "border-slate-200 bg-white",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-[11px] font-extrabold uppercase tracking-wider", variant === "after" ? "text-orange-600" : "text-slate-400")}>{label}</p>
        <span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black", style.bg, style.text)}>{snapshot.grade}</span>
      </div>
      <p className="mt-2 text-4xl font-black tracking-tight text-slate-900 tnum">
        {snapshot.total}
        <span className="ml-1 text-sm font-bold text-slate-400">/100</span>
      </p>
      <p className="mt-0.5 text-xs font-bold text-slate-600">{snapshot.gradeLabel}</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200/70">
        <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${pct}%` }} />
      </div>
      <dl className="mt-4 space-y-1.5 text-[11px] text-slate-600">
        <div className="flex justify-between gap-2">
          <dt>실제 AI 질문 커버리지</dt>
          <dd className="font-extrabold text-slate-900 tnum">
            {snapshot.questionCovered}/{snapshot.questionTotal} ({snapshot.questionTotal > 0 ? Math.round((snapshot.questionCovered / snapshot.questionTotal) * 100) : 0}%)
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>선호 출처 유형 구조 적합도</dt>
          <dd className="font-extrabold text-slate-900 tnum">{snapshot.typeFitPct}%</dd>
        </div>
      </dl>
    </div>
  );
}

export default function PatchSimulationSection({ data }: { data: PatchApiResponse }) {
  const { patch } = data;
  const { simulation } = patch;
  const before = simulation.before;
  const after = simulation.after;

  return (
    <section id="section-sim" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="04"
        title="패치 전 → 후 예상 AI 인용 커버리지 시뮬레이션"
        subtitle="같은 채점 기준으로 패치본 원고와 JSON-LD를 다시 채점했습니다. 패치를 적용했을 때 AI 질문 커버리지와 인용 적합도가 얼마나 오르는지 비교합니다."
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">비교 기준 데이터</span>
        <a href={genrankCategoryUrl(data.diagnosis.category.key)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          GenRank {data.diagnosis.category.name} 업종 페이지 <ArrowUpRightIcon className="h-3 w-3" />
        </a>
        {genrankWeekUrl(data.diagnosis.meta.weekStart, data.diagnosis.category.key) && (
          <a href={genrankWeekUrl(data.diagnosis.meta.weekStart, data.diagnosis.category.key) ?? "#"} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            측정 주차 {patch.week?.isoLabel ?? ""} ({patch.week?.basisDate ?? ""} 기준) 에디션 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        )}
      </div>

      <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr]">
        <ScoreColumn label="패치 전 · 지금 초안" snapshot={before} variant="before" />
        <div className="flex items-center justify-center lg:flex-col lg:gap-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-stone-900 text-white shadow-lg shadow-orange-500/25">
            <ArrowRightIcon className="h-5 w-5 rotate-90 lg:rotate-0" />
          </span>
          <Pill className="bg-emerald-50 text-emerald-700 ring-emerald-200">
            <SparklesIcon className="h-3 w-3" /> +{simulation.gain}점 상승 예상
          </Pill>
        </div>
        <ScoreColumn label="패치 후 · 구조화 패치본" snapshot={after} variant="after" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* 항목별 비교 */}
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-extrabold text-slate-900">항목별 전 → 후 비교</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">GenRank 실제 질문·인용 출처 기준 · 측정 주차 {patch.week?.short ?? "–"}</p>
          </div>
          <ul className="divide-y divide-slate-50 px-5">
            {simulation.gains.map((gain) => (
              <li key={gain.label} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <p className="text-xs font-extrabold text-slate-800">{gain.label}</p>
                <div className="flex items-center gap-2 text-[11px] font-bold tnum">
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-slate-600">{gain.before}</span>
                  <ArrowRightIcon className="h-3.5 w-3.5 text-slate-400" />
                  <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-700">{gain.after}</span>
                  <span className={cn("rounded-full px-2 py-0.5", gain.improved ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500")}>
                    {gain.delta}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <p className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] leading-relaxed text-slate-500">{simulation.note}</p>
        </div>

        {/* 차원별 점수 + 새로 커버되는 질문 */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-extrabold text-slate-900">4개 축 점수 변화</h3>
            <div className="mt-3 space-y-3">
              {DIMENSION_LABELS.map((dimension) => {
                const beforeValue = before.dimensions[dimension.key];
                const afterValue = after.dimensions[dimension.key];
                const beforePct = Math.round((beforeValue / dimension.max) * 100);
                const afterPct = Math.round((afterValue / dimension.max) * 100);
                return (
                  <div key={dimension.key}>
                    <div className="flex items-baseline justify-between gap-2 text-[11px]">
                      <span className="font-extrabold text-slate-700">{dimension.label}</span>
                      <span className="font-black text-slate-900 tnum">
                        {beforeValue} <span className="text-slate-400">→</span> <span className="text-emerald-600">{afterValue}</span>
                        <span className="text-slate-400"> / {dimension.max}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-slate-300" style={{ width: `${Math.max(2, beforePct)}%` }} />
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-orange-600" style={{ width: `${Math.max(2, afterPct)}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-slate-400">회색 = 패치 전 · 컬러 = 패치 후</p>
          </div>

          {simulation.newlyCoveredQuestions.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-extrabold text-slate-900">패치로 새로 커버되는 AI 질문 {simulation.newlyCoveredQuestions.length}개</h3>
              <ul className="mt-2 space-y-1.5">
                {simulation.newlyCoveredQuestions.map((question) => (
                  <li key={question} className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-700">
                    <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>“{question}”</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
