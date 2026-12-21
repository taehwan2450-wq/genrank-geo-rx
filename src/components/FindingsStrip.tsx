import { buildFindings } from "@/lib/findings";
import type { DiagnosisResponse } from "@/lib/types";
import { measurementWeek } from "@/lib/week";
import { ArrowUpRightIcon } from "./Icons";

/**
 * 첫 화면 히어로 바로 아래에 붙는 "한눈에 보는 교차 사실" 스트립.
 * GEO 발견 카드보다 먼저, 실측 수치 옆에 측정 주차(2026-52주)와 GenRank.com 원문 경로 직접 링크를 보여 준다.
 */
export default function FindingsStrip({ diagnosis }: { diagnosis: DiagnosisResponse }) {
  const all = buildFindings(diagnosis);
  const findings = all.slice(0, 3);
  const weekIso = measurementWeek(diagnosis.meta.weekStart)?.isoLabel ?? diagnosis.meta.weekStart;
  if (findings.length === 0) return null;

  return (
    <div id="findings-strip" className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center border border-orange-700 bg-orange-50 px-2 py-1 font-mono text-[10px] font-bold text-orange-800">
        순위표만 봐선 모르는 교차 사실 {all.length}
      </span>
      {findings.map((finding, index) => {
        const metric = finding.metrics.find((m) => m.href && m.path);
        const href = metric?.href ?? finding.links[0]?.href ?? "#findings";
        return (
          <a
            key={finding.id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={`${finding.title} — GenRank 원문 ${metric?.path ?? ""}`}
            className={`${index > 1 ? "hidden sm:inline-flex" : "inline-flex"} max-w-full items-center gap-1 rounded-full border border-stone-400 bg-white px-2.5 py-1 text-[10.5px] font-bold text-stone-800 transition hover:border-orange-700 hover:text-orange-800`}
          >
            <span className="break-keep">{finding.short ?? finding.kicker}</span>
            <span className="shrink-0 font-mono text-[9.5px] font-bold text-stone-500">{weekIso}</span>
            {metric?.path && (
              <span className="break-all font-mono text-[9.5px] font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2">
                {metric.path}
              </span>
            )}
            <ArrowUpRightIcon className="h-2.5 w-2.5 shrink-0" />
          </a>
        );
      })}
      <a href="#findings" className="text-[10.5px] font-bold text-stone-600 underline decoration-stone-300 underline-offset-2 hover:text-orange-800">
        교차 발견 {all.length}개 전체 보기 ↓
      </a>
    </div>
  );
}
