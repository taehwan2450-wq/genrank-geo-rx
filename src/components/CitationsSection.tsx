"use client";

import { useState } from "react";
import { clamp, fmtDateKo, fmtInt, fmtPct } from "@/lib/labels";
import { genrankCategoryUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { DiagnosisResponse } from "@/lib/types";
import { ArrowRightIcon, ArrowUpRightIcon, ChartIcon, FlowIcon, GlobeIcon, LinkIcon, RadarIcon } from "./Icons";
import { Pill, SectionHeading } from "./ui";

function truncateMiddle(value: string, max = 52): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 12)}…${value.slice(-10)}`;
}

export default function CitationsSection({ data }: { data: DiagnosisResponse }) {
  const { citations, graph, meta } = data;
  const [showAllDomains, setShowAllDomains] = useState(false);

  const typesWithData = citations.types.filter((type) => type.responses > 0);
  const typesEmpty = citations.types.filter((type) => type.responses === 0);
  const topType = typesWithData[0] ?? null;
  const topDomain = citations.domains[0] ?? null;
  const citationRate = citations.totals.answers > 0 ? citations.totals.citedAnswers / citations.totals.answers : 0;
  const visibleDomains = showAllDomains ? citations.domains : citations.domains.slice(0, 8);

  return (
    <section id="section-2" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="B"
        title="경쟁 환경 참고 — 실제 AI 인용 출처 X-Ray"
        subtitle="AI가 이 업종 질문에 답할 때 실제로 어떤 채널의 글을 긁어가는지, 9개 도메인 유형 비중과 인용된 실제 페이지 URL까지 전부 보여줍니다. (02단계 출처 유형 구조 갭의 원본 데이터)"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">이 데이터의 GenRank 출처</span>
        <a href={genrankCategoryUrl(data.category.key)} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          {data.category.name} 업종 페이지 ↗
        </a>
        {genrankWeekUrl(meta.weekStart, data.category.key) && (
          <a href={genrankWeekUrl(meta.weekStart, data.category.key) ?? "#"} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            이 측정 주차 에디션 ↗
          </a>
        )}
        <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
          전체 출처(인용) 순위 ↗
        </a>
      </div>

      {/* 핵심 지표 4개 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <ChartIcon className="h-3.5 w-3.5" /> 유형별 인용 응답
          </div>
          <p className="mt-1.5 text-2xl font-black tnum text-slate-900">{fmtInt(citations.totals.responses)}<span className="ml-1 text-xs font-bold text-slate-400">건</span></p>
          <p className="mt-0.5 text-[11px] text-slate-500 tnum">
            AI 답변 {fmtInt(citations.totals.answers)}개 · 출처 인용 답변 {fmtInt(citations.totals.citedAnswers)}개
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <RadarIcon className="h-3.5 w-3.5" /> 최다 인용 유형
          </div>
          <p className="mt-1.5 truncate text-xl font-black text-slate-900">{topType?.label ?? "–"}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 tnum">
            {topType ? `비중 ${fmtPct(topType.share, 1)} · ${fmtInt(topType.responses)}건` : "아직 인용 데이터 없음"}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <GlobeIcon className="h-3.5 w-3.5" /> 최다 인용 도메인
          </div>
          <p className="mt-1.5 truncate text-xl font-black text-slate-900">{topDomain?.domain ?? "–"}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 tnum">
            {topDomain ? `${topDomain.responses}건 · ${topDomain.typeLabel} · ${topDomain.models}개 AI` : "아직 인용 데이터 없음"}
          </p>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <LinkIcon className="h-3.5 w-3.5" /> AI 답변의 출처 인용률
          </div>
          <p className="mt-1.5 text-2xl font-black tnum text-slate-900">{fmtPct(citationRate)}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 tnum">
            {fmtDateKo(citations.weekStart ?? meta.weekStart)} 주간 · 측정 {fmtInt(citations.totals.asked)}회
          </p>
        </div>
      </div>

      {/* 유형별 비중 + 인용 도메인 */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">9개 도메인 유형별 인용 비중</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">유형별 인용 응답 합계 기준(복수 유형 인용 포함)</p>
            </div>
            <Pill className="bg-slate-100 text-slate-600 ring-slate-200">{fmtDateKo(citations.weekStart ?? meta.weekStart)}</Pill>
          </div>

          {typesWithData.length > 0 ? (
            <>
              <div className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                {typesWithData.map((type) => (
                  <div
                    key={type.type}
                    title={`${type.label} ${fmtPct(type.share, 1)}`}
                    style={{ width: `${Math.max(type.share * 100, 1.5)}%`, backgroundColor: type.color }}
                  />
                ))}
              </div>

              <ul className="mt-4 space-y-2.5">
                {typesWithData.map((type, index) => (
                  <li key={type.type}>
                    <div className="flex items-center gap-2">
                      <span className="w-4 text-[10px] font-bold text-slate-400 tnum">{index + 1}</span>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: type.color }} />
                      <span className="text-xs font-bold text-slate-800">{type.label}</span>
                      <span className="ml-auto text-xs font-extrabold text-slate-900 tnum">{fmtPct(type.share, 1)}</span>
                      <span className="w-12 text-right text-[11px] text-slate-400 tnum">{fmtInt(type.responses)}건</span>
                    </div>
                    <div className="ml-6 mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${clamp(type.share * 100, 2, 100)}%`, backgroundColor: type.color }}
                      />
                    </div>
                    <p className="ml-6 mt-1 text-[10px] leading-relaxed text-slate-400">
                      {type.byModel
                        .filter((entry) => entry.responses > 0)
                        .map((entry) => `${entry.short} ${entry.responses}`)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>

              {typesEmpty.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <span className="text-[10px] font-semibold text-slate-400">이번 주 인용 0건:</span>
                  {typesEmpty.map((type) => (
                    <span key={type.type} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                      {type.label}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="mt-6 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-400">
              이번 주에는 이 업종의 인용 데이터가 아직 집계되지 않았습니다.
            </p>
          )}
        </div>

        <div className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">AI가 실제로 인용한 도메인</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">인용 응답 수 순 · 각 도메인에서 가장 많이 인용된 페이지 포함</p>
            </div>
            <Pill className="bg-orange-50 text-orange-700 ring-orange-200">총 {citations.domains.length}개 도메인</Pill>
          </div>

          {citations.domains.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-400">
              인용된 도메인이 없습니다.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {visibleDomains.map((domain, index) => (
                <li key={domain.domain} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-extrabold text-slate-500 tnum">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <a
                          href={`https://${domain.domain}`}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="inline-flex items-center gap-1 text-[13px] font-extrabold text-slate-900 underline-offset-2 hover:text-orange-700 hover:underline"
                        >
                          {domain.domain}
                          <ArrowUpRightIcon className="h-3 w-3 text-slate-400" />
                        </a>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: `${domain.color}1a`, color: domain.color }}
                        >
                          {domain.typeLabel}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 tnum">
                          인용 {domain.responses}건 · 질문 {domain.questions}개 · {domain.models}개 AI
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${clamp((domain.responses / Math.max(citations.domains[0].responses, 1)) * 100, 4, 100)}%`,
                            backgroundColor: domain.color,
                          }}
                        />
                      </div>
                      {domain.urls.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {domain.urls.map((url) => (
                            <li key={url.url} className="flex items-start gap-1.5 text-[11px] leading-relaxed">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-300" />
                              <a
                                href={url.url}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                className="min-w-0 flex-1 text-slate-500 underline-offset-2 hover:text-orange-700 hover:underline"
                              >
                                <span className="line-clamp-1 font-medium text-slate-600">{url.title}</span>
                                <span className="line-clamp-1 text-[10px] text-slate-400">{truncateMiddle(url.url, 72)}</span>
                              </a>
                              <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 tnum">
                                {url.responses}건
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {citations.domains.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAllDomains((prev) => !prev)}
              className="mt-3 w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
            >
              {showAllDomains ? "접기" : `도메인 더 보기 (${citations.domains.length - 8}개)`}
            </button>
          )}
        </div>
      </div>

      {/* AI별 출처 인용률 + Top URL */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-extrabold text-slate-900">AI 채널별 출처 인용률</h3>
          <p className="mt-0.5 text-[11px] text-slate-400">해당 AI가 출처를 단 답변 ÷ AI가 답한 측정 수</p>
          <ul className="mt-4 space-y-3">
            {citations.answers.map((answer) => {
              const rate = answer.answers > 0 ? answer.citedAnswers / answer.answers : 0;
              return (
                <li key={answer.model_id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">{answer.short}</span>
                    <span className="font-extrabold text-slate-900 tnum">{fmtPct(rate)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-orange-700"
                      style={{ width: `${clamp(rate * 100, answer.citedAnswers > 0 ? 4 : 0, 100)}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-400 tnum">
                    출처 인용 답변 {answer.citedAnswers} / AI 답변 {answer.answers} / 요청 {answer.asked}
                  </p>
                </li>
              );
            })}
          </ul>
          {citations.answers.length === 0 && (
            <p className="mt-4 text-xs text-slate-400">AI 채널별 인용 데이터가 없습니다.</p>
          )}
        </div>

        <div className="card p-5 lg:col-span-3">
          <h3 className="text-sm font-extrabold text-slate-900">AI가 실제로 링크한 Top 인용 URL</h3>
          <p className="mt-0.5 text-[11px] text-slate-400">
            클릭하면 AI 답변에 인용된 실제 페이지로 이동합니다 · {fmtDateKo(citations.weekStart ?? meta.weekStart)} 주간
          </p>
          {citations.topUrls.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-400">인용 URL 데이터가 없습니다.</p>
          ) : (
            <ol className="mt-3 space-y-2.5">
              {citations.topUrls.slice(0, 6).map((url, index) => (
                <li key={`${url.url}-${index}`}>
                  <a
                    href={url.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="group flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 transition hover:border-orange-200 hover:bg-orange-50/50"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white text-[10px] font-extrabold text-slate-500 ring-1 ring-slate-200 tnum">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-xs font-bold text-slate-800 group-hover:text-orange-700">
                        {url.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 line-clamp-1 text-[10px] text-slate-400">
                        <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-500 ring-1 ring-slate-200">
                          {url.domain}
                        </span>
                        <span>{url.typeLabel}</span>
                        <span className="truncate">· {truncateMiddle(url.url, 56)}</span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-white px-2 py-1 text-[10px] font-extrabold text-orange-700 ring-1 ring-orange-100 tnum">
                      인용 {url.responses}건
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* 동시 언급 경쟁사 + 인용 흐름 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">동시 언급 경쟁사 (최근 4주)</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                같은 AI 답변에서 나란히 이름이 오른 브랜드 {graph.window ? `(${fmtDateKo(graph.window.from_week)} ~ ${fmtDateKo(graph.window.to_week)})` : ""}
              </p>
            </div>
            <Pill className="bg-slate-100 text-slate-600 ring-slate-200">노드 {graph.competitors.length}개</Pill>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {graph.competitors.map((competitor) => (
              <span
                key={competitor.name}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
              >
                {competitor.rank !== null && <span className="text-slate-400 tnum">{competitor.rank}위</span>}
                {competitor.name}
                <span className="text-[10px] font-bold text-orange-600 tnum">{competitor.answers}회</span>
              </span>
            ))}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-[11px] font-bold text-slate-500">함께 언급된 쌍 Top {Math.min(6, graph.edges.length)}</p>
            <ul className="mt-2 space-y-2">
              {graph.edges.slice(0, 6).map((edge, index) => (
                <li key={`${edge.a}-${edge.b}-${index}`} className="flex items-center gap-2 text-xs">
                  <span className="w-4 text-[10px] font-bold text-slate-400 tnum">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold text-slate-700">
                    {edge.a} <span className="text-slate-300">↔</span> {edge.b}
                  </span>
                  <span className="shrink-0 text-[11px] font-bold text-slate-600 tnum">{edge.answers}개 답변</span>
                  <span className="hidden shrink-0 text-[10px] text-slate-400 sm:inline tnum">{edge.surfaces}개 AI</span>
                </li>
              ))}
            </ul>
            {graph.edges.length === 0 && <p className="mt-2 text-xs text-slate-400">동시 언급 데이터가 없습니다.</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                <FlowIcon className="h-4 w-4 text-orange-500" /> 도메인 → 브랜드 인용 흐름
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                어떤 도메인의 글이 특정 브랜드를 AI 답변으로 밀어주는지 보여줍니다 (최근 4주)
              </p>
            </div>
            <Pill className="bg-slate-100 text-slate-600 ring-slate-200">상위 {Math.min(8, graph.domainFlow.length)}개</Pill>
          </div>

          <ul className="mt-3 space-y-2">
            {graph.domainFlow.slice(0, 8).map((flow, index) => (
              <li
                key={`${flow.domain}-${flow.entityName}-${index}`}
                className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white text-[10px] font-extrabold text-slate-500 ring-1 ring-slate-200 tnum">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-700">{flow.domain}</span>
                <span
                  className="hidden shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold sm:inline"
                  style={{ backgroundColor: `${flow.color}1a`, color: flow.color }}
                >
                  {flow.typeLabel}
                </span>
                <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                <span className="min-w-0 flex-1 truncate text-xs font-extrabold text-slate-900">
                  {flow.entityName}
                  {flow.entityRank !== null && <span className="ml-1 text-[10px] font-semibold text-slate-400 tnum">{flow.entityRank}위</span>}
                </span>
                <span className="shrink-0 text-[11px] font-bold text-orange-600 tnum">{flow.answers}건</span>
              </li>
            ))}
          </ul>
          {graph.domainFlow.length === 0 && (
            <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-400">
              도메인→브랜드 인용 흐름 데이터가 없습니다.
            </p>
          )}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-400">
        출처:{" "}
        <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-500 underline-offset-2 hover:underline">
          GenRank.com
        </a>{" "}
        카테고리 인용(Citations)·그래프(Graph) API v2 · 한국어 인덱스 · {fmtDateKo(citations.weekStart ?? meta.weekStart)} 주간 데이터.
        도메인 유형은 GenRank.com의 9개 분류(포털·블로그, SNS, 커뮤니티, 디렉터리·지도, 쇼핑, 언론·미디어, 레퍼런스, 공공기관·공식, 기타·공식사이트)를 따릅니다.
      </p>
    </section>
  );
}
