import { fmtInt, fmtPct } from "@/lib/labels";
import { genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { DiagnosisResponse, PatchStudioResult } from "@/lib/types";
import { measurementWeek } from "@/lib/week";
import { josaTail } from "@/lib/lab";
import { ArrowUpRightIcon } from "./Icons";

/**
 * 경쟁사 인용 역설계 (v7) — 1위 경쟁사와 내 초안을 1:1 대조표로 해부한다.
 * 왼쪽: GenRank `/entities/{1위}/overview` 실측(질문별 4주 포함률·언급 채널·인용 출처 스택).
 * 오른쪽: 내 초안의 현재 상태(질문 커버·출처 유형·FAQPage).
 * 모든 수치 옆에 GenRank 원문 링크(브랜드 /e/, 질문 /q/, 업종 /c/)를 붙인다.
 */
export default function CompetitorReverse({
  diagnosis,
  patch,
  anchor = "competitor-reverse",
}: {
  diagnosis: DiagnosisResponse;
  patch: PatchStudioResult;
  anchor?: string | null;
}) {
  const comp = diagnosis.competitor ?? null;
  if (!comp) return null;
  const run = diagnosis.runnerUp ?? null;
  const week = measurementWeek(diagnosis.meta.weekStart);
  const weekIso = week?.isoLabel ?? diagnosis.meta.weekStart;
  const catUrl = genrankCategoryUrl(diagnosis.category.key);
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);
  const items = patch.questionCoverage.items;
  const itemOf = (slug: string) => items.find((q) => q.slug === slug);
  const weak = comp.weakQuestions.filter((q) => q.active).slice(0, 3);
  const strong = comp.strongQuestions[0] ?? null;
  const topSources = comp.sources.slice(0, 3);
  const runOwn = run?.website ? run.sources.find((s) => s.domain === run.website || s.domain.endsWith(`.${run.website}`) || run.website!.endsWith(`.${s.domain}`)) ?? null : null;
  const minTop = Math.min(...comp.questions.map((q) => (q.inclusionRate === null ? 1 : q.inclusionRate)));

  const coveredBadge = (slug: string) => {
    const item = itemOf(slug);
    if (!item) return <span className="font-mono text-[10px] font-bold text-stone-400">GenRank 질문 목록 밖</span>;
    return item.covered ? (
      <span className="font-mono text-[10px] font-bold text-emerald-700">✓ 내 초안 커버</span>
    ) : (
      <span className="font-mono text-[10px] font-bold text-rose-700">✗ 누락 — {item.missing.slice(0, 2).join(", ") || "질문 문장"}</span>
    );
  };

  return (
    <section id={anchor ?? undefined} aria-labelledby="reverse-title" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            경쟁사 인용 역설계 · Competitor Citation Reverse · 측정 주차 {weekIso}
          </p>
          <h2 id="reverse-title" className="display-serif mt-1 break-keep text-2xl font-black leading-tight tracking-tight text-stone-950 sm:text-3xl">
            1위 <span className="text-orange-700">{comp.name}</span>{josaTail(comp.name, "이가")} AI에 인용되는 방식 vs 내 초안 {diagnosis.brand.name}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
          <span className="border border-stone-400 px-2 py-1 font-mono text-stone-700">1위 근거: /entities/{comp.slug}/overview</span>
          <a
            href={comp.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-stone-400 px-2 py-1 text-stone-800 hover:border-orange-700 hover:text-orange-800"
          >
            GenRank 1위 브랜드 페이지 <ArrowUpRightIcon className="h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      <p className="mt-2 max-w-3xl break-keep text-xs leading-relaxed text-stone-700">
        “1위가 어느 질문에서 강하고 어디가 비었는지, 어떤 출처 도메인에 실려 인용되는지”를 먼저 해부하고 내 초안의 빈칸을 그 자리에 맞춥니다.
        왼쪽 열은 모두 GenRank API v2 실측({weekIso}), 오른쪽 열은 지금 초안을 같은 채점 엔진으로 돌린 값입니다.
      </p>

      <div className="mt-3 overflow-x-auto border border-stone-900">
        <table className="w-full min-w-[720px] border-collapse text-left align-top text-xs">
          <thead>
            <tr className="bg-stone-900 text-stone-50">
              <th scope="col" className="w-36 border-r border-stone-700 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-300">
                역설계 항목
              </th>
              <th scope="col" className="border-r border-stone-700 px-3 py-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-300">1위 경쟁사 실측</span>
                <span className="mt-0.5 block display-serif text-[15px] font-black text-stone-50">
                  {comp.name} <span className="font-mono text-[10px] font-semibold text-stone-400">1위 · {comp.score.toFixed(1)}점</span>
                </span>
              </th>
              <th scope="col" className="px-3 py-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-300">내 초안 현재</span>
                <span className="mt-0.5 block display-serif text-[15px] font-black text-stone-50">
                  {diagnosis.brand.name} <span className="font-mono text-[10px] font-semibold text-stone-400">{patch.score.total}점 · 질문 {patch.questionCoverage.covered}/{patch.questionCoverage.total}</span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300">
            <tr>
              <th scope="row" className="border-r border-stone-300 bg-[#fbf9f3] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                01 종합 순위
              </th>
              <td className="border-r border-stone-300 px-3 py-2.5 font-mono text-[11px] font-bold text-stone-900">
                {comp.rank}위 · {comp.score.toFixed(1)}점{comp.previousRank !== null ? ` (전주 ${comp.previousRank}위)` : ""}
                <br />
                <a href={comp.href} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2">
                  {weekIso} · /ko-kr/e/{comp.slug} <ArrowUpRightIcon className="h-2.5 w-2.5" />
                </a>
              </td>
              <td className="px-3 py-2.5 font-mono text-[11px] font-bold text-stone-900">
                {diagnosis.brand.rank !== null ? `${diagnosis.brand.rank}위 · ${diagnosis.brand.score?.toFixed(1) ?? "–"}점` : "미순위(신규·4주 순위 없음)"}
                <br />
                <span className="text-[10px] font-semibold text-stone-500">같은 순위표에서 비교 — 내 초안은 이 순위표에 없음을 전제로 패치</span>
              </td>
            </tr>

            <tr>
              <th scope="row" className="border-r border-stone-300 bg-[#fbf9f3] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                02 4주 포함률
              </th>
              <td className="border-r border-stone-300 px-3 py-2.5">
                <span className="font-mono text-base font-black text-stone-900 tnum">
                  {comp.inclusionRate4w !== null ? fmtPct(comp.inclusionRate4w, 1) : "–"}
                </span>
                <span className="ml-1 font-mono text-[10.5px] font-semibold text-stone-500">
                  ({fmtInt(comp.mentions4w ?? 0)}/{fmtInt(comp.trials4w ?? 0)}회 · 질문 {comp.questionsScored ?? "–"}개)
                </span>
                <p className="mt-0.5 break-keep text-[10.5px] leading-relaxed text-stone-600">이 업종 질문 전체에서 1위 브랜드가 한 번이라도 불린 비율.</p>
              </td>
              <td className="px-3 py-2.5">
                <span className="font-mono text-base font-black text-stone-900 tnum">{patch.questionCoverage.covered}/{patch.questionCoverage.total}</span>
                <span className="ml-1 font-mono text-[10.5px] font-semibold text-stone-500">GenRank 활성 질문 커버</span>
                <p className="mt-0.5 break-keep text-[10.5px] leading-relaxed text-stone-600">
                  출처 유형 적합도 {patch.typeFit.fitPct}% ({patch.typeFit.topTypeLabel}) · 누락 질문 {patch.questionCoverage.missing.length}개
                </p>
              </td>
            </tr>

            <tr>
              <th scope="row" className="border-r border-stone-300 bg-[#fbf9f3] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                03 인용 출처 스택
              </th>
              <td className="border-r border-stone-300 px-3 py-2.5">
                <ul className="space-y-1">
                  {topSources.map((s) => (
                    <li key={s.domain} className="flex flex-wrap items-baseline gap-x-1.5">
                      <a href={s.href} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-[11px] font-black text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">
                        {s.domain}
                      </a>
                      <span className="font-mono text-[10.5px] font-bold text-stone-800">
                        {s.answers}답변 · {s.questions}질문 · {s.surfaces}채널
                      </span>
                      <span className="font-mono text-[9.5px] font-semibold text-stone-500">{s.typeLabel}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 break-keep text-[10.5px] leading-relaxed text-stone-600">
                  {comp.website
                    ? comp.citedAnswers === 0
                      ? `1위 공식 사이트 ${comp.website}는 4주 인용 0답변 — 제3자 출처에 기대는 구조입니다.`
                      : `1위 공식 사이트 ${comp.website}는 4주 인용 ${comp.citedAnswers}답변.`
                    : "GenRank에 저장된 1위 공식 웹사이트가 없어, 인용 출처가 모두 제3자 도메인입니다."}
                </p>
              </td>
              <td className="px-3 py-2.5">
                <p className="break-keep text-[11px] font-bold leading-relaxed text-stone-900">
                  내 초안에 준비된 인용 출처: <span className="text-orange-800">홈페이지 FAQPage JSON-LD {patch.jsonLd.faqCount}문항</span> ({patch.jsonLd.schemaType})
                </p>
                <p className="mt-1 break-keep text-[10.5px] leading-relaxed text-stone-600">
                  위 1위의 출처 도메인 유형({topSources.map((s) => s.typeLabel).filter((v, i, a) => a.indexOf(v) === i).join("·")})에 내 글이 올라갈 수 있게, 출처 유형 적합도를 {patch.typeFit.fitPct}%까지 올린 상태입니다.
                </p>
              </td>
            </tr>

            <tr>
              <th scope="row" className="border-r border-stone-300 bg-[#fbf9f3] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                04 1위가 비어 있는 질문
              </th>
              <td className="border-r border-stone-300 px-3 py-2.5">
                <ul className="space-y-1.5">
                  {weak.map((q) => (
                    <li key={q.slug} className="break-keep">
                      <a href={q.href} target="_blank" rel="noopener noreferrer" className="text-[11.5px] font-extrabold text-stone-900 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                        “{q.text}”
                      </a>
                      <span className="ml-1.5 font-mono text-[10.5px] font-black text-orange-800">
                        {q.inclusionRate !== null ? `${fmtPct(q.inclusionRate, 1)} (${q.mentions}/${q.trials}회)` : `상위 10개 밖 (≤${fmtPct(Math.min(0.039, minTop), 1)})`}
                      </span>
                      {q.inclusionRate !== null && q.zeroChannels > 0 && (
                        <span className="ml-1 font-mono text-[9.5px] font-semibold text-stone-500">· 주 채널 {q.channels.filter((c) => c.trials > 0).length}개 중 {q.zeroChannels}개 0회</span>
                      )}
                    </li>
                  ))}
                  {weak.length === 0 && <li className="text-[11px] text-stone-500">이 업종 활성 질문 중 포함률 20% 이하인 질문이 없습니다.</li>}
                </ul>
              </td>
              <td className="px-3 py-2.5">
                <ul className="space-y-1.5">
                  {weak.map((q) => (
                    <li key={q.slug} className="break-keep text-[10.5px] leading-relaxed">
                      <span className="block font-bold text-stone-800">“{q.text.slice(0, 28)}{q.text.length > 28 ? "…" : ""}”</span>
                      {coveredBadge(q.slug)}
                    </li>
                  ))}
                  {weak.length === 0 && <li className="text-[11px] text-stone-500">—</li>}
                </ul>
              </td>
            </tr>

            {strong && (
              <tr>
                <th scope="row" className="border-r border-stone-300 bg-[#fbf9f3] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                  05 1위가 독점하는 질문
                </th>
                <td className="border-r border-stone-300 px-3 py-2.5 break-keep">
                  <a href={strong.href} target="_blank" rel="noopener noreferrer" className="text-[11.5px] font-extrabold text-stone-900 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                    “{strong.text}”
                  </a>
                  <span className="ml-1.5 font-mono text-[10.5px] font-black text-stone-900">
                    {strong.inclusionRate !== null ? fmtPct(strong.inclusionRate, 1) : "–"} ({strong.mentions}/{strong.trials}회)
                  </span>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-stone-600">
                    이 질문은 1위가 거의 매번 불립니다. 정면보다는 내 강점이 다른 질문(04)에서 먼저 자리를 잡는 편이 빠릅니다.
                  </p>
                </td>
                <td className="px-3 py-2.5 break-keep">
                  <span className="block text-[10.5px] font-bold text-stone-800">“{strong.text.slice(0, 28)}{strong.text.length > 28 ? "…" : ""}”</span>
                  {coveredBadge(strong.slug)}
                </td>
              </tr>
            )}

            {run && (
              <tr>
                <th scope="row" className="border-r border-stone-300 bg-[#fbf9f3] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                  06 2위와의 차이
                </th>
                <td className="border-r border-stone-300 px-3 py-2.5 break-keep text-[10.5px] leading-relaxed text-stone-800">
                  <a href={run.href} target="_blank" rel="noopener noreferrer" className="font-extrabold text-stone-900 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                    2위 {run.name}
                  </a>{" "}
                  (4주 포함률 {run.inclusionRate4w !== null ? fmtPct(run.inclusionRate4w, 1) : "–"} · {fmtInt(run.mentions4w ?? 0)}/{fmtInt(run.trials4w ?? 0)}회)
                  <br />
                  {runOwn
                    ? `자사 사이트 ${runOwn.domain}이(가) ${runOwn.answers}답변에 인용 — 자기 도메인이 곧 인용 출처인 유형입니다.`
                    : run.website
                      ? `공식 사이트 ${run.website} 인용 ${run.citedAnswers ?? "–"}답변.`
                      : "GenRank에 저장된 공식 웹사이트가 없는 유형입니다."}
                </td>
                <td className="px-3 py-2.5 break-keep text-[10.5px] leading-relaxed text-stone-700">
                  내 초안이 홈페이지에 붙일 JSON-LD: <b className="font-mono">{patch.jsonLd.schemaType} + FAQPage {patch.jsonLd.faqCount}문항</b>
                  <br />
                  내 도메인이 인용되려면 <a href="https://www.genrank.com/ko-kr/sources" target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">GenRank 전체 인용 출처 ↗</a>에 올라 있는 출처 유형(블로그·디렉터리·공식 사이트)과 같은 구조가 필요합니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-stone-500">
        <span className="font-mono font-bold text-stone-600">원문 링크</span>
        <a href={comp.href} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
          1위 {comp.name} /ko-kr/e/{comp.slug} ↗
        </a>
        {weak[0] && (
          <a href={genrankQuestionUrl(weak[0].slug)} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
            빈 질문 /ko-kr/q/{weak[0].slug} ↗
          </a>
        )}
        <a href={catUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
          업종 /ko-kr/c/{diagnosis.category.key} ↗
        </a>
        {weekUrl && (
          <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
            {weekIso} 에디션 ↗
          </a>
        )}
        <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
          전체 인용 출처 ↗
        </a>
        <span className="ml-auto font-mono text-[10px] font-semibold text-stone-500">출처: GenRank.com · 측정 주차 {weekIso} (API week_start {diagnosis.meta.weekStart})</span>
      </p>
    </section>
  );
}
