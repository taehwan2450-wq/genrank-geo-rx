"use client";

import { genrankCategoryUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse, PatchDimensionScore } from "@/lib/types";
import { AlertIcon, ArrowRightIcon, ArrowUpRightIcon, CheckIcon, CloseIcon, SparklesIcon, TargetIcon } from "./Icons";
import { Pill, SectionHeading, cn } from "./ui";

export function gradeStyle(grade: string): {
  text: string;
  bg: string;
  ring: string;
  stroke: string;
  bar: string;
  darkBadge: string;
} {
  switch (grade) {
    case "A":
      return {
        text: "text-emerald-700",
        bg: "bg-emerald-50",
        ring: "ring-emerald-200",
        stroke: "#10b981",
        bar: "bg-emerald-500",
        darkBadge: "bg-emerald-400/20 text-emerald-200 ring-emerald-300/30",
      };
    case "B":
      return {
        text: "text-orange-700",
        bg: "bg-orange-50",
        ring: "ring-orange-200",
        stroke: "#6366f1",
        bar: "bg-orange-500",
        darkBadge: "bg-orange-400/20 text-orange-200 ring-orange-300/30",
      };
    case "C":
      return {
        text: "text-amber-700",
        bg: "bg-amber-50",
        ring: "ring-amber-200",
        stroke: "#ef9c0b",
        bar: "bg-amber-500",
        darkBadge: "bg-amber-400/20 text-amber-200 ring-amber-300/30",
      };
    default:
      return {
        text: "text-rose-700",
        bg: "bg-rose-50",
        ring: "ring-rose-200",
        stroke: "#f43f5e",
        bar: "bg-rose-500",
        darkBadge: "bg-rose-400/20 text-rose-200 ring-rose-300/30",
      };
  }
}

export function ScoreRing({
  score,
  max = 100,
  grade,
  size = "h-36 w-36",
}: {
  score: number;
  max?: number;
  grade: string;
  size?: string;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, score / max));
  const color = gradeStyle(grade).stroke;
  return (
    <div className={cn("relative shrink-0", size)}>
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${circumference * pct} ${circumference}`}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black leading-none tracking-tight text-slate-900 tnum">{score}</span>
        <span className="mt-0.5 text-[10px] font-bold text-slate-400">/ {max}점</span>
      </div>
    </div>
  );
}

function DimensionBar({ dimension }: { dimension: PatchDimensionScore }) {
  const pct = Math.round((dimension.score / dimension.max) * 100);
  const barColor = pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-orange-500" : pct >= 25 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-extrabold text-slate-900">{dimension.label}</p>
        <p className="shrink-0 text-sm font-black text-slate-900 tnum">
          {dimension.score}
          <span className="text-xs font-bold text-slate-400"> / {dimension.max}</span>
        </p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={cn("h-full rounded-full transition-all", barColor)} style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{dimension.summary}</p>
    </div>
  );
}

export default function PatchScoreSection({ data }: { data: PatchApiResponse }) {
  const { patch } = data;
  const style = gradeStyle(patch.score.grade);

  return (
    <section id="section-score" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="01"
        title="초안 AI 인용 적합도 채점"
        subtitle="발행 직전 초안을 GenRank의 실제 AI 질문(questions)과 실제 인용 출처 유형(citations)에 대조해 4개 축 100점 만점으로 채점했습니다."
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">채점에 쓴 GenRank 데이터</span>
        <a href={genrankCategoryUrl(data.diagnosis.category.key)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          {data.diagnosis.category.name} 업종 페이지 <ArrowUpRightIcon className="h-3 w-3" />
        </a>
        {genrankWeekUrl(data.diagnosis.meta.weekStart, data.diagnosis.category.key) && (
          <a href={genrankWeekUrl(data.diagnosis.meta.weekStart, data.diagnosis.category.key) ?? "#"} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            GenRank 측정 주차 {patch.week?.isoLabel ?? ""} 에디션 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        )}
        <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          AI 인용 출처 순위 <ArrowUpRightIcon className="h-3 w-3" />
        </a>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_1fr]">
        {/* 종합 점수 */}
        <div className={cn("card flex flex-col items-center p-6 text-center ring-1", style.ring)}>
          <Pill className={cn("ring-0", style.bg, style.text)}>
            <TargetIcon className="h-3.5 w-3.5" /> AI 인용 적합도
          </Pill>
          <div className="mt-4">
            <ScoreRing score={patch.score.total} grade={patch.score.grade} />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-xl text-base font-black", style.bg, style.text)}>
              {patch.score.grade}
            </span>
            <span className="text-base font-extrabold text-slate-900">{patch.score.gradeLabel}</span>
          </div>
          <p className="mt-3 break-keep text-xs leading-relaxed text-slate-600">{patch.score.verdict}</p>
          <a
            href="#section-sim"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-orange-700"
          >
            패치 후 예상 {patch.simulation.after.total}점 ({patch.simulation.after.grade}등급) 보기
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </a>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            {patch.contentType} · 초안 {patch.draftChars.toLocaleString("ko-KR")}자 · 측정 주차 {patch.week?.short ?? "–"}
          </p>
        </div>

        {/* 4개 축 */}
        <div className="grid gap-3 sm:grid-cols-2">
          {patch.dimensions.map((dimension) => (
            <DimensionBar key={dimension.key} dimension={dimension} />
          ))}
        </div>
      </div>

      {/* 구조 신호 체크리스트 */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <SparklesIcon className="h-4 w-4 text-orange-500" /> 초안 구조 신호 체크리스트
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              AI가 발췌하기 쉬운 형식과 이 업종에서 인용 비중이 큰 출처 유형이 요구하는 구조를 초안이 갖췄는지 봅니다.
            </p>
          </div>
          <Pill className="bg-slate-100 text-slate-600 ring-slate-200">
            통과 {patch.signals.filter((signal) => signal.passed).length} / {patch.signals.length}
          </Pill>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {patch.signals.map((signal) => (
            <li
              key={signal.key}
              className={cn(
                "rounded-2xl border px-3.5 py-3",
                signal.passed ? "border-emerald-100 bg-emerald-50/50" : "border-rose-100 bg-rose-50/40",
              )}
            >
              <div className="flex items-start gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white",
                    signal.passed ? "bg-emerald-500" : "bg-rose-400",
                  )}
                >
                  {signal.passed ? <CheckIcon className="h-3 w-3" /> : <CloseIcon className="h-3 w-3" />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900">{signal.label}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-600">{signal.detail}</p>
                  {!signal.passed && <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{signal.hint}</p>}
                  {signal.typeLabels.length > 0 && (
                    <p className="mt-1.5 flex flex-wrap gap-1">
                      {signal.typeLabels.slice(0, 3).map((label) => (
                        <span key={label} className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-inset ring-slate-200">
                          {label}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
        {patch.signals.some((signal) => !signal.passed) && (
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
            <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
            실패한 신호는 03단계 ‘AI 인용 패치’의 JSON-LD·구조화 원고에 자동으로 채워 넣었습니다.
          </p>
        )}
      </div>
    </section>
  );
}
