import { buildFindings } from "@/lib/findings";
import { genrankCategoryUrl, genrankDisplayPath, genrankWeekUrl } from "@/lib/links";
import type { DiagnosisResponse } from "@/lib/types";
import { measurementWeek } from "@/lib/week";
import { ArrowUpRightIcon } from "./Icons";

/**
 * "이 서비스가 아니면 알 수 없던 사실" — GenRank 여러 응답을 교차 계산한 발견.
 * 서버 렌더(정적 HTML)에서도 그대로 보이도록 훅 없이 렌더한다.
 *
 * v6: 모든 실측 수치 옆에 (1) 측정 주차(2026-52주)와 (2) 그 수치가 나온 GenRank.com 원문 페이지
 *     직접 링크(/ko-kr/c/… 업종 · /ko-kr/q/… 질문 · /ko-kr/e/… 브랜드 · /ko-kr/w/… 에디션)를 붙인다.
 */
export default function FindingsSection({
  diagnosis,
  compact = false,
  anchor = "findings",
}: {
  diagnosis: DiagnosisResponse;
  compact?: boolean;
  anchor?: string | null;
}) {
  const findings = buildFindings(diagnosis);
  if (findings.length === 0) return null;

  const week = measurementWeek(diagnosis.meta.weekStart);
  const weekIso = week?.isoLabel ?? diagnosis.meta.weekStart;
  const weekShort = week?.short ?? weekIso;
  const weekSlug = week?.isoLabel?.replace(/주$/, "") ?? null;
  const categoryUrl = genrankCategoryUrl(diagnosis.category.key);
  const categoryPath = genrankDisplayPath(categoryUrl);
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);
  const weekPath = weekUrl ? genrankDisplayPath(weekUrl) : null;

  return (
    <section id={anchor ?? undefined} aria-labelledby="findings-title" className={compact ? "mt-8" : "scroll-mt-24"}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            GEO 발견 · 교차 계산 인사이트 · 이 서비스가 아니면 알 수 없는 사실
          </p>
          <h2 id="findings-title" className="display-serif mt-1 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
            GenRank 순위표만 봐선 절대 모릅니다 — <span className="text-orange-700">응답을 맞대야 보이는 교차 사실 {findings.length}가지</span>
          </h2>
        </div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">
          {findings.length} findings · rankings × matrix × citations × graph · 측정 주차 {weekShort}
        </p>
      </div>

      <p className="mt-2 max-w-3xl break-keep text-xs leading-relaxed text-stone-700">
        순위표나 언급률을 다시 그린 것이 아니라, GenRank API v2의 <b className="text-stone-900">순위(rankings)·4주 언급 매트릭스(matrix)·인용 출처(citations)·동시 언급(graph)</b>{" "}
        응답을 서로 대조해 계산한 발견입니다. <b className="text-stone-900">모든 실측 수치 바로 옆에 측정 주차({weekIso})와 그 수치가 나온 GenRank.com 원문 페이지 직접 링크</b>
        (업종 <span className="font-mono">{categoryPath}</span> · 질문 <span className="font-mono">/ko-kr/q/…</span> · 브랜드 <span className="font-mono">/ko-kr/e/…</span> · 에디션 <span className="font-mono">{weekPath ?? "/ko-kr/w/…"}</span>)를 붙였습니다.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border border-stone-900 bg-stone-900 px-3 py-2 text-[11px] font-bold text-stone-100">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-orange-300">측정 주차 {weekIso}</span>
        <a href={categoryUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-orange-100 underline decoration-orange-400 underline-offset-2 hover:text-white">
          업종 원문 <span className="font-mono font-semibold">{categoryPath}</span> <ArrowUpRightIcon className="h-2.5 w-2.5" />
        </a>
        {weekUrl && weekPath && (
          <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-orange-100 underline decoration-orange-400 underline-offset-2 hover:text-white">
            {weekSlug} 에디션 <span className="font-mono font-semibold">{weekPath}</span> <ArrowUpRightIcon className="h-2.5 w-2.5" />
          </a>
        )}
        <span className="text-stone-300">출처: GenRank.com 공개 API v2 (week_start {diagnosis.meta.weekStart})</span>
      </div>

      <ol className="mt-4 grid gap-0 border border-stone-900 sm:grid-cols-2">
        {findings.map((finding, index) => (
          <li
            key={finding.id}
            className={`flex flex-col border-stone-300 px-4 py-4 sm:px-5 ${
              index > 0 ? "border-t sm:border-t-0" : ""
            } ${index % 2 === 1 ? "sm:border-l" : ""} ${index >= 2 ? "sm:border-t" : ""}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700">
                {String(index + 1).padStart(2, "0")} · {finding.kicker}
              </p>
              <span className="shrink-0 border border-stone-300 bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-stone-600">
                측정 주차 {weekIso}
              </span>
            </div>
            <h3 className="display-serif mt-1.5 break-keep text-[15px] font-black leading-snug text-stone-950 sm:text-base">
              {finding.title}
            </h3>
            <p className="mt-2 break-keep text-xs leading-relaxed text-stone-700">{finding.body}</p>

            <dl className="mt-3 grid gap-2.5 border-t border-stone-200 pt-2.5 sm:grid-cols-3">
              {finding.metrics.map((metric) => (
                <div key={metric.label} className="min-w-0">
                  <dt className="text-[10px] font-bold leading-snug text-stone-500">{metric.label}</dt>
                  <dd className="break-words font-mono text-[11.5px] font-black leading-snug text-stone-900 tnum">{metric.value}</dd>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[9.5px] leading-tight">
                    <span className="font-mono font-bold text-stone-500">{weekIso}</span>
                    {metric.href && metric.path ? (
                      <a
                        href={metric.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`GenRank 원문 페이지: ${metric.path}`}
                        className="inline-flex max-w-full items-center gap-0.5 break-all font-mono font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                      >
                        {metric.path} <ArrowUpRightIcon className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-3 space-y-1 border-t border-stone-200 pt-2.5">
              {finding.evidence.map((evidence) => (
                <p key={evidence.source} className="break-keep text-[10.5px] leading-relaxed text-stone-500">
                  <span className="mr-1.5 font-mono font-bold text-stone-700">근거 {evidence.source}</span>
                  {evidence.detail}
                </p>
              ))}
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-[10.5px]">
                {finding.links.map((link) => (
                  <a
                    key={`${finding.id}-${link.href}`}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                  >
                    {link.label}{" "}
                    {link.href.startsWith("https://www.genrank.com") && <span className="font-mono font-medium text-stone-500">{genrankDisplayPath(link.href)}</span>}{" "}
                    <ArrowUpRightIcon className="h-2.5 w-2.5" />
                  </a>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
