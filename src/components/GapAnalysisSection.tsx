"use client";

import Link from "next/link";
import { fmtInt, fmtPct } from "@/lib/labels";
import { genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import { ArrowUpRightIcon, CheckIcon, CloseIcon, GlobeIcon, RadarIcon, TargetIcon } from "./Icons";
import { Pill, SectionHeading, cn } from "./ui";

export default function GapAnalysisSection({ data }: { data: PatchApiResponse }) {
  const { patch, diagnosis } = data;
  const { questionCoverage, typeFit } = patch;
  const coveragePct = questionCoverage.total > 0 ? Math.round((questionCoverage.covered / questionCoverage.total) * 100) : 0;
  const topType = typeFit.items[0] ?? null;
  const missingItems = questionCoverage.items.filter((item) => !item.covered);
  const coveredItems = questionCoverage.items.filter((item) => item.covered);
  const allSynthetic = questionCoverage.items.length > 0 && questionCoverage.items.every((item) => item.synthetic);
  const categoryUrl = genrankCategoryUrl(diagnosis.category.key);
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);

  return (
    <section id="section-gaps" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="02"
        title="누락 질문 갭 & AI 선호 출처 유형 구조 갭"
        subtitle="GenRank에 실제로 측정된 이 업종 AI 질문과 실제 인용 출처 유형 비중에 초안을 비춰, 빠진 질문과 부족한 구조를 짚습니다."
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">이 데이터의 GenRank 출처</span>
        <a href={categoryUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          {diagnosis.category.name} 업종 페이지 <ArrowUpRightIcon className="h-3 w-3" />
        </a>
        {weekUrl && (
          <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            {patch.week?.isoLabel ?? "측정 주차"} 에디션 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        )}
        <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          GenRank 전체 출처 순위 <ArrowUpRightIcon className="h-3 w-3" />
        </a>
      </div>
      {allSynthetic && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
          GenRank에 아직 이 업종의 활성 질문이 공개되지 않아 기본 질문 4개로 대체해 채점했습니다. 질문이 공개되면 그 주차부터 실제 질문으로 자동 갱신됩니다.
        </p>
      )}

      {/* 질문 커버리지 */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <TargetIcon className="h-4 w-4 text-orange-500" /> AI가 실제로 묻는 질문 커버리지
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              GenRank <code className="rounded bg-slate-100 px-1 py-0.5">/questions</code> · 측정 질문 {questionCoverage.total}개
              {patch.week ? ` · 측정 주차 ${patch.week.short}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Pill className="bg-orange-50 text-orange-700 ring-orange-200">
              커버 {questionCoverage.covered} / {questionCoverage.total}
            </Pill>
            <Pill className={missingItems.length > 0 ? "bg-rose-50 text-rose-700 ring-rose-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"}>
              누락 {missingItems.length}개
            </Pill>
          </div>
        </div>

        <div className="px-5 pt-4">
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-orange-700"
              style={{ width: `${Math.max(2, coveragePct)}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            실제 AI 질문 {questionCoverage.total}개 중 <b className="text-slate-800">{questionCoverage.covered}개({coveragePct}%)</b>에 초안이 답하고
            있습니다. 키워드 일치율 60% 이상이면 ‘커버’로 판정합니다.
          </p>
        </div>

        <div className="grid gap-4 p-5 lg:grid-cols-2">
          {/* 누락 질문 */}
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-500">
              <CloseIcon className="h-3.5 w-3.5" /> 누락된 질문 갭 {missingItems.length}개 — 패치 FAQ에 자동 반영
            </p>
            {missingItems.length === 0 ? (
              <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-3 text-xs font-semibold text-emerald-700">
                이 업종의 실제 AI 질문을 모두 다루고 있습니다.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {missingItems.map((item) => (
                  <li key={item.slug} className="rounded-2xl border border-rose-100 bg-rose-50/50 px-3.5 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-orange-600 ring-1 ring-inset ring-orange-100">
                        {item.intentLabel}
                      </span>
                      {item.synthetic && <Pill className="bg-slate-100 text-slate-500 ring-slate-200">기본 질문</Pill>}
                    </div>
                    <p className="mt-1.5 text-[13px] font-extrabold leading-snug text-slate-900">“{item.text}”</p>
                    {!item.synthetic && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] font-semibold">
                        <Link href={`/q/${diagnosis.category.key}/${item.slug}`} className="text-stone-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                          질문별 패치 페이지
                        </Link>
                        <a href={genrankQuestionUrl(item.slug)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
                          GenRank 질문 페이지 <ArrowUpRightIcon className="h-3 w-3" />
                        </a>
                      </p>
                    )}
                    <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                      빠진 키워드:
                      {item.missing.map((keyword) => (
                        <span key={keyword} className="rounded-full bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700">
                          {keyword}
                        </span>
                      ))}
                      {item.matched.length > 0 && (
                        <>
                          <span className="ml-1 text-slate-400">· 일치:</span>
                          {item.matched.map((keyword) => (
                            <span key={keyword} className="rounded-full bg-white px-1.5 py-0.5 font-semibold text-slate-500 ring-1 ring-inset ring-slate-200">
                              {keyword}
                            </span>
                          ))}
                        </>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 커버 질문 */}
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">
              <CheckIcon className="h-3.5 w-3.5" /> 이미 다루는 질문 {coveredItems.length}개
            </p>
            {coveredItems.length === 0 ? (
              <p className="mt-2 rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-500">
                아직 커버한 질문이 없습니다. 아래 패치본을 붙여넣으면 모든 질문을 다룰 수 있습니다.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {coveredItems.map((item) => (
                  <li key={item.slug} className="rounded-2xl border border-emerald-100 bg-emerald-50/40 px-3.5 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-orange-600 ring-1 ring-inset ring-orange-100">
                        {item.intentLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-bold leading-snug text-slate-800">“{item.text}”</p>
                    {!item.synthetic && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] font-semibold">
                        <Link href={`/q/${diagnosis.category.key}/${item.slug}`} className="text-stone-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                          질문별 패치 페이지
                        </Link>
                        <a href={genrankQuestionUrl(item.slug)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
                          GenRank 질문 페이지 <ArrowUpRightIcon className="h-3 w-3" />
                        </a>
                      </p>
                    )}
                    {item.matched.length > 0 && (
                      <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                        일치 키워드:
                        {item.matched.map((keyword) => (
                          <span key={keyword} className="rounded-full bg-white px-1.5 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                            {keyword}
                          </span>
                        ))}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* 선호 출처 유형 구조 */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <RadarIcon className="h-4 w-4 text-emerald-500" /> 이 업종 AI가 선호하는 출처 유형 대비 구조 적합도
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              GenRank <code className="rounded bg-slate-100 px-1 py-0.5">/citations</code> · 유형별 인용 응답 {fmtInt(typeFit.totalResponses)}건 ·
              가중 구조 적합도 {typeFit.fitPct}%
            </p>
          </div>
          <Pill className="bg-emerald-50 text-emerald-700 ring-emerald-200">최다 인용 유형 · {typeFit.topTypeLabel}</Pill>
        </div>

        {typeFit.totalResponses === 0 && (
          <p className="mx-5 mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
            GenRank에 이 업종의 인용 출처 집계가 아직 없어, 기본 구조 기준(정의문·목록·브랜드명)으로 채점했습니다. 다음 측정 주차에 인용이 쌓이면 유형별 가중치가 자동으로 적용됩니다.
          </p>
        )}
        <div className="grid gap-5 p-5 lg:grid-cols-2">
          <div className="space-y-3">
            {typeFit.items.map((item) => {
              const fitPct = Math.round(item.fit * 100);
              return (
                <div key={item.type} className="rounded-2xl border border-slate-100 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <p className="truncate text-xs font-extrabold text-slate-900">{item.label}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11px] font-bold text-slate-500 tnum">
                      <span>인용 비중 {fmtPct(item.share, 1)}</span>
                      <span className={cn("rounded-full px-1.5 py-0.5", fitPct >= 80 ? "bg-emerald-50 text-emerald-700" : fitPct >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700")}>
                        구조 {fitPct}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-orange-400" style={{ width: `${Math.max(3, Math.min(100, item.share * 100 * 1.8))}%` }} />
                    </div>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn("h-full rounded-full", fitPct >= 80 ? "bg-emerald-500" : fitPct >= 50 ? "bg-amber-400" : "bg-rose-400")}
                        style={{ width: `${Math.max(3, fitPct)}%` }}
                      />
                    </div>
                  </div>
                  {item.missing.length > 0 ? (
                    <p className="mt-2 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                      부족한 구조:
                      {item.missing.map((missing) => (
                        <span key={missing} className="rounded-full bg-rose-50 px-1.5 py-0.5 font-bold text-rose-600 ring-1 ring-inset ring-rose-100">
                          {missing}
                        </span>
                      ))}
                    </p>
                  ) : (
                    <p className="mt-2 text-[11px] font-semibold text-emerald-600">요구 구조를 모두 갖췄습니다.</p>
                  )}
                </div>
              );
            })}
            <p className="text-[11px] leading-relaxed text-slate-400">
              막대 왼쪽은 GenRank 인용 비중(유형별), 오른쪽은 초안이 그 유형이 요구하는 구조를 갖춘 비율입니다. 인용 비중이 큰 유형의 구조가 비어 있을수록 AI 답변에서
              밀립니다{topType ? ` — 이 업종은 ‘${topType.label}’이(가) 인용의 ${fmtPct(topType.share, 1)}를 차지합니다.` : ""}
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-orange-700">
                <GlobeIcon className="h-3.5 w-3.5" /> AI가 실제로 인용한 글 제목 예시 (GenRank 실측)
              </p>
              <ul className="mt-2 space-y-2">
                {typeFit.actualExampleTitles.length === 0 && (
                  <li className="text-xs text-slate-500">이 업종은 아직 인용 페이지가 충분하지 않습니다.</li>
                )}
                {typeFit.actualExampleTitles.map((item) => (
                  <li key={item.url} className="rounded-xl bg-white px-3 py-2 ring-1 ring-inset ring-orange-100">
                    <p className="line-clamp-2 text-xs font-bold text-slate-800">{item.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-bold text-slate-500">{item.typeLabel}</span>
                      {item.domain} · 인용 {item.responses}건
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-0.5 font-semibold text-orange-600 hover:underline">
                        원문 <ArrowUpRightIcon className="h-3 w-3" />
                      </a>
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                이런 제목·형식(질문형 제목 → 3줄 결론 → 표 → FAQ)을 따라 쓰는 것이 가장 빠릅니다. 03단계 패치 원고에 같은 구조를 넣었습니다.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-[11px] leading-relaxed text-slate-500">
              <p className="font-extrabold text-slate-700">참고 · 경쟁 환경 데이터</p>
              <p className="mt-1">
                업종 1위 <b className="text-slate-800">{diagnosis.rankings.leader?.name ?? "–"}</b>
                {" · "}
                {diagnosis.brand.rank !== null ? `내 브랜드 ${diagnosis.brand.rank}위` : "내 브랜드 미순위"}
                {diagnosis.citations.domains[0] ? ` · 최다 인용 도메인 ${diagnosis.citations.domains[0].domain}` : ""}
                {diagnosis.blankChannel ? ` · 최우선 공략 AI 채널 ${diagnosis.blankChannel.short}` : ""}
              </p>
              <p className="mt-1">
                결과 아래 <a href="#section-1" className="font-bold text-orange-600 hover:underline">경쟁 환경 참고 근거</a>에서 6개 AI 사각지대 진단과 인용 출처 X-Ray 전체를
                볼 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
