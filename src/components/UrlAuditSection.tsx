import { fmtInt } from "@/lib/labels";
import { genrankCategoryUrl, genrankSourcesUrl } from "@/lib/links";
import type { DiagnosisResponse, SiteAuditResult } from "@/lib/types";
import { CheckIcon, CloseIcon, GlobeIcon, InfoIcon } from "./Icons";

/**
 * 실제 URL 크롤 검사 × GenRank 대조 결과.
 * - 페이지 자체 검사(메타·JSON-LD·FAQ·h1·alt·본문) 13항목 + GEO 준비도 점수
 * - GenRank 활성 질문 커버리지 · AI 인용 출처 도메인 포함 여부 · 최다 인용 유형 대조 facts
 */
export default function UrlAuditSection({
  audit,
  diagnosis,
  anchor = "url-audit",
  compact = false,
}: {
  audit: SiteAuditResult;
  diagnosis: DiagnosisResponse;
  anchor?: string | null;
  compact?: boolean;
}) {
  if (!audit.ok) {
    return (
      <section id={anchor ?? undefined} className={compact ? "mt-6" : "scroll-mt-24"}>
        <div className="border border-stone-900 bg-[#fbf9f3]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-900 bg-stone-900 px-4 py-2.5 text-stone-50">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-300">
              <GlobeIcon className="h-3.5 w-3.5" /> 실제 URL 크롤 검사
            </p>
            <p className="font-mono text-[10px] text-stone-300">{audit.host ?? audit.requestedUrl}</p>
          </div>
          <div className="flex items-start gap-2 px-4 py-3.5 text-xs leading-relaxed text-stone-700">
            <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-orange-700" />
            <div>
              <p className="font-bold text-stone-900">“{audit.requestedUrl}” 페이지를 검사하지 못했습니다.</p>
              <p className="mt-1">{audit.error ?? "페이지를 불러오지 못했습니다."}</p>
              <p className="mt-1 text-stone-500">
                초안 채점·패치 결과는 URL 검사와 별개로 정상 생성되었습니다. 주소를 확인해 다시 검사하거나, 주소 없이 초안만으로 진행해도 됩니다.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const joined = audit.joined;
  const failedChecks = audit.checks.filter((c) => !c.passed);
  const passedChecks = audit.checks.filter((c) => c.passed);
  const fetchedAt = new Date(audit.fetchedAt);
  const fetchedLabel = Number.isNaN(fetchedAt.getTime())
    ? audit.fetchedAt
    : fetchedAt.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" });

  return (
    <section id={anchor ?? undefined} aria-labelledby="url-audit-title" className={compact ? "mt-8" : "scroll-mt-24 space-y-4"}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            실제 URL 크롤 검사 × GenRank 대조
          </p>
          <h2 id="url-audit-title" className="display-serif mt-1 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
            내 페이지 <span className="break-all text-orange-700">{audit.host}</span>의 GEO 준비도{" "}
            <span className="tnum">{audit.score}</span>
            <span className="text-base font-bold text-stone-500"> / 100</span>
          </h2>
        </div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
          HTTP {audit.status} · {fmtInt(audit.bytes)} bytes · {fmtInt(audit.elapsedMs)}ms · {fetchedLabel}
        </p>
      </div>

      <p className="max-w-3xl break-keep text-xs leading-relaxed text-stone-700">
        {audit.summary} — <span className="break-all font-mono text-[11px] text-stone-500">{audit.finalUrl}</span>
      </p>

      {/* 1) 이 서비스가 아니면 알 수 없는 사실 (페이지 × GenRank) */}
      {joined && (
        <div className="border border-stone-900 bg-[#fbf9f3]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-900 bg-stone-900 px-4 py-2.5 text-stone-50">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-300">
              이 페이지 × GenRank 응답 — 교차로만 보이는 사실
            </p>
            <p className="font-mono text-[10px] font-semibold text-stone-300">
              활성 질문 {joined.questionCovered}/{joined.questionTotal} 커버 · AI 인용 도메인 {joined.domain.inCitations ? `${joined.domain.responses}건` : "0건"}
            </p>
          </div>
          <ul className="space-y-2 px-4 py-3.5 sm:px-5">
            {joined.facts.map((fact) => (
              <li key={fact} className="flex items-start gap-2 break-keep text-xs leading-relaxed text-stone-800">
                <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange-700" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5 border-t border-stone-200 px-4 py-2.5 sm:px-5">
            {joined.checks.map((check) => (
              <span
                key={check.key}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${
                  check.passed ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-rose-300 bg-rose-50 text-rose-800"
                }`}
                title={check.detail}
              >
                {check.passed ? <CheckIcon className="h-3 w-3" /> : <CloseIcon className="h-3 w-3" />}
                {check.label} · {check.detail}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-200 px-4 py-2 text-[10.5px] text-stone-500 sm:px-5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">GenRank.com 데이터 원문</span>
            <a href={genrankCategoryUrl(diagnosis.category.key)} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">
              {diagnosis.category.name} 업종 페이지 ↗
            </a>
            <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">
              전체 AI 인용 출처 순위 ↗
            </a>
            <span>· AI 인용 도메인 {joined.topCitationDomains.map((d) => `${d.domain}(${d.responses})`).join(" · ")}</span>
          </div>
        </div>
      )}

      {/* 2) 페이지 검사 항목 */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
            <h3 className="text-sm font-extrabold text-stone-900">페이지 GEO 검사 항목 13</h3>
            <p className="font-mono text-[10px] font-bold text-stone-500">
              통과 {passedChecks.length} · 보완 {failedChecks.length}
            </p>
          </div>
          <ul className="divide-y divide-stone-100">
            {audit.checks.map((check) => (
              <li key={check.key} className="px-4 py-2.5">
                <p className="flex items-start gap-2 text-xs font-bold text-stone-900">
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                      check.passed ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {check.passed ? <CheckIcon className="h-3 w-3" /> : <CloseIcon className="h-3 w-3" />}
                  </span>
                  <span className="min-w-0">
                    {check.label}
                    <span className="ml-1.5 font-mono text-[10px] font-semibold text-stone-400">배점 {check.weight}</span>
                    <span className="block break-words font-normal leading-relaxed text-stone-600">{check.detail}</span>
                    {!check.passed && <span className="mt-0.5 block break-keep text-[10.5px] font-medium leading-relaxed text-orange-800">→ {check.hint}</span>}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          {/* 메타·구조 요약 */}
          <div className="card p-4">
            <h3 className="text-sm font-extrabold text-stone-900">읽어 온 메타·구조</h3>
            <dl className="mt-2 space-y-1.5 text-[11px] leading-relaxed">
              <div>
                <dt className="font-semibold text-stone-500">title ({audit.titleLength}자)</dt>
                <dd className="break-words text-stone-800">{audit.title ?? "없음"}</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">meta description ({audit.metaDescriptionLength}자)</dt>
                <dd className="break-words text-stone-800">{audit.metaDescription ?? "없음"}</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">og:image · canonical · lang · viewport</dt>
                <dd className="break-words text-stone-800">
                  {audit.ogImage ? "og:image 있음" : "og:image 없음"} · {audit.canonical ? "canonical 있음" : "canonical 없음"} ·{" "}
                  {audit.lang ? `lang=${audit.lang}` : "lang 없음"} · {audit.hasViewport ? "viewport OK" : "viewport 없음"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">JSON-LD {audit.jsonLdBlocks}개 · FAQ {audit.faqQuestionCount}문항</dt>
                <dd className="break-words text-stone-800">
                  {audit.jsonLdTypes.length > 0 ? audit.jsonLdTypes.join(", ") : "JSON-LD 없음"} · LocalBusiness/Service{" "}
                  {audit.hasLocalBusiness || audit.hasService ? "있음" : "없음"} · Organization {audit.hasOrganization ? "있음" : "없음"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-500">
                  h1 {audit.h1.length}개 · h2 {audit.h2Count} · h3 {audit.h3Count} · img {audit.imgCount}(alt {audit.imgAltCount}) · 본문 {fmtInt(audit.textLength)}자
                </dt>
                <dd className="break-words text-stone-800">{audit.h1[0] ?? "h1 없음"}</dd>
              </div>
            </dl>
            {audit.textPreview && (
              <p className="mt-2 border-t border-stone-200 pt-2 text-[10.5px] leading-relaxed text-stone-500">
                <span className="font-mono font-bold text-stone-700">크롤 본문 발췌</span> {audit.textPreview.slice(0, 180)}…
              </p>
            )}
          </div>

          {/* 질문 커버리지 */}
          {joined && joined.questionHits.length > 0 && (
            <div className="card p-4">
              <h3 className="text-sm font-extrabold text-stone-900">
                GenRank 활성 질문 {joined.questionTotal}개 중 <span className="text-orange-700">{joined.questionCovered}개</span>를 이 페이지가 답함
              </h3>
              <ul className="mt-2 space-y-1.5">
                {joined.questionHits.slice(0, 8).map((hit) => (
                  <li key={hit.slug} className="text-[11px] leading-snug text-stone-800">
                    <span
                      className={`mr-1.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        hit.covered ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {hit.covered ? "커버" : "누락"}
                    </span>
                    “{hit.text}”
                    {!hit.covered && hit.missing.length > 0 && <span className="text-stone-500"> — 빠진 키워드 {hit.missing.join(", ")}</span>}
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
