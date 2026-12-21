"use client";

import { genrankCategoryUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import ActionBar from "./ActionBar";
import BlindSpotSection from "./BlindSpotSection";
import CitationLab from "./CitationLab";
import CitationsSection from "./CitationsSection";
import CompetitorReverse from "./CompetitorReverse";
import FindingsSection from "./FindingsSection";
import GapAnalysisSection from "./GapAnalysisSection";
import PatchOutputSection from "./PatchOutputSection";
import PatchScoreSection from "./PatchScoreSection";
import PatchSimulationSection from "./PatchSimulationSection";
import PrescriptionSection from "./PrescriptionSection";
import ResultHeader from "./ResultHeader";
import ShareSection from "./ShareSection";
import UrlAuditSection from "./UrlAuditSection";

export default function ResultView({ data, preferredSlug }: { data: PatchApiResponse; preferredSlug?: string | null }) {
  const { diagnosis, patch } = data;
  const categoryUrl = genrankCategoryUrl(diagnosis.category.key);
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);
  const realQuestionCount = patch.questionCoverage.items.filter((item) => !item.synthetic).length;
  const emptyQuestions = realQuestionCount === 0;
  const emptyCitations = diagnosis.citations.totals.responses === 0;

  return (
    <div className="space-y-12 sm:space-y-16">
      <ResultHeader data={data} />
      {(emptyQuestions || emptyCitations) && (
        <div role="status" className="rounded-lg border border-orange-300 bg-orange-50 px-4 py-3 text-xs font-semibold leading-relaxed text-orange-900">
          <b>빈 결과 안내</b> — {emptyQuestions && "이 업종에는 GenRank에 공개된 활성 질문이 없어 기본 질문 4개로 대체해 채점했습니다. 다른 업종을 고르거나 잠시 후 다시 시도해 주세요. "}
          {emptyCitations && "이 업종의 AI 인용 출처 집계가 아직 없어 출처 유형 구조는 기본 유형 기준으로 안내합니다. "}
          빈 결과여도 초안 점수·패치·JSON-LD는 아래에 그대로 생성됩니다.
        </div>
      )}
      <ActionBar data={data} />
      <CitationLab
        diagnosis={diagnosis}
        initialDraft={patch.manuscript.before}
        facts={data.exampleFacts}
        weekLabel={patch.week?.isoLabel}
        preferredSlug={preferredSlug}
      />
      <CompetitorReverse diagnosis={diagnosis} patch={patch} />
      <PatchScoreSection data={data} />
      <GapAnalysisSection data={data} />
      <FindingsSection diagnosis={diagnosis} />
      {data.siteAudit && <UrlAuditSection audit={data.siteAudit} diagnosis={diagnosis} />}
      <PatchOutputSection data={data} />
      <PatchSimulationSection data={data} />

      <details className="group rounded-xl border border-stone-300 bg-[#fbf9f3] px-5 py-4">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">Reference · 경쟁 환경 참고 근거 (펼쳐 보기)</p>
            <p className="display-serif mt-1 text-base font-black text-stone-950">
              기존의 6개 AI 사각지대 진단 · AI 인용 출처 X-Ray · 1위 탈환 처방전
            </p>
            <p className="mt-1 max-w-3xl break-keep text-xs leading-relaxed text-stone-600">
              첫 화면의 순위표가 아니라, <b className="text-stone-900">“왜 이 질문·이 출처 유형을 먼저 패치해야 하는지”를 뒷받침하는 참고 근거</b>입니다.
              이 업종에서 AI가 어느 채널을 인용하고 어떤 브랜드가 앞서 있는지 확인이 필요할 때만 펼쳐 보세요.
            </p>
          </div>
          <span className="shrink-0 rounded-md border border-stone-400 px-3 py-1.5 text-xs font-bold text-stone-800 group-open:bg-stone-900 group-open:text-stone-50">
            펼치기 / 접기
          </span>
        </summary>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-200 pt-3 text-[11px] text-stone-500">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">GenRank.com 데이터 원문</span>
          <a href={categoryUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            {diagnosis.category.name} 업종 페이지 ↗
          </a>
          {weekUrl && (
            <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
              {patch.week?.isoLabel ?? "측정 주차"} × {diagnosis.category.name} 에디션 ↗
            </a>
          )}
          <a href={genrankSourcesUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
            전체 AI 인용 출처 순위 ↗
          </a>
        </div>
        <div className="mt-8 space-y-12">
          <BlindSpotSection data={diagnosis} />
          <CitationsSection data={diagnosis} />
          <PrescriptionSection data={diagnosis} exampleFilled={Boolean(patch.exampleFilled)} />
        </div>
      </details>

      <ShareSection
        data={diagnosis}
        draft={patch.manuscript.before}
        reportText={patch.reportText}
        weekLabel={patch.week?.short ?? diagnosis.meta.weekStart}
      />

      <div className="border-t border-stone-300 pt-6 text-center text-[11px] leading-relaxed text-stone-500">
        리포트 데이터 출처:{" "}
        <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-extrabold text-stone-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
          출처: GenRank.com
        </a>{" "}
        · GenRank API v2 한국어 인덱스 · GenRank 측정 주차 {patch.week?.short ?? diagnosis.meta.weekStart} · 방법론 v
        {diagnosis.meta.methodologyVersion} · 자동 생성 시각 {new Date(diagnosis.meta.generatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
      </div>
    </div>
  );
}
