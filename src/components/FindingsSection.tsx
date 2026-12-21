import { buildFindings } from "@/lib/findings";
import { genrankCategoryUrl } from "@/lib/links";
import type { DiagnosisResponse } from "@/lib/types";
import { ArrowUpRightIcon } from "./Icons";

/**
 * "이 서비스가 아니면 알 수 없던 사실" — GenRank 여러 응답을 교차 계산한 발견.
 * 서버 렌더(정적 HTML)에서도 그대로 보이도록 훅 없이 렌더한다.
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

  return (
    <section id={anchor ?? undefined} aria-labelledby="findings-title" className={compact ? "mt-8" : "scroll-mt-24"}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            GEO 발견 · 교차 계산 인사이트
          </p>
          <h2 id="findings-title" className="display-serif mt-1 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
            GenRank 화면에는 없는, <span className="text-orange-700">응답을 맞대야 보이는 사실</span>
          </h2>
        </div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">
          {findings.length} findings · rankings × matrix × citations × graph
        </p>
      </div>

      <p className="mt-2 max-w-3xl break-keep text-xs leading-relaxed text-stone-600">
        순위표나 언급률을 다시 그린 것이 아니라, GenRank API v2의 <b className="text-stone-900">순위(rankings)·4주 언급 매트릭스(matrix)·인용 출처(citations)·동시 언급(graph)</b>{" "}
        응답을 서로 대조해 계산한 발견입니다. 각 발견마다 근거 수치와 근거가 된 API 응답, GenRank 원문 링크를 붙였습니다. (측정 주차 {diagnosis.meta.weekStart} · 출처: GenRank.com)
      </p>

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
              <a
                href={genrankCategoryUrl(diagnosis.category.key)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-mono text-[10px] font-semibold text-stone-500 underline decoration-stone-300 underline-offset-2 hover:text-orange-800"
              >
                GenRank 원문 ↗
              </a>
            </div>
            <h3 className="display-serif mt-1.5 break-keep text-[15px] font-black leading-snug text-stone-950 sm:text-base">
              {finding.title}
            </h3>
            <p className="mt-2 break-keep text-xs leading-relaxed text-stone-700">{finding.body}</p>

            <dl className="mt-3 grid gap-1.5 border-t border-stone-200 pt-2.5 sm:grid-cols-3">
              {finding.metrics.map((metric) => (
                <div key={metric.label} className="min-w-0">
                  <dt className="text-[10px] font-bold text-stone-500">{metric.label}</dt>
                  <dd className="break-words font-mono text-[11.5px] font-black leading-snug text-stone-900 tnum">{metric.value}</dd>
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
                    {link.label} <ArrowUpRightIcon className="h-2.5 w-2.5" />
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
