"use client";

import type { PatchApiResponse } from "@/lib/types";
import BlindSpotSection from "./BlindSpotSection";
import CitationsSection from "./CitationsSection";
import GapAnalysisSection from "./GapAnalysisSection";
import PatchOutputSection from "./PatchOutputSection";
import PatchScoreSection from "./PatchScoreSection";
import PatchSimulationSection from "./PatchSimulationSection";
import PrescriptionSection from "./PrescriptionSection";
import ResultHeader from "./ResultHeader";
import ShareSection from "./ShareSection";

export default function ResultView({ data }: { data: PatchApiResponse }) {
  const { diagnosis, patch } = data;
  return (
    <div className="space-y-12 sm:space-y-16">
      <ResultHeader data={data} />
      <PatchScoreSection data={data} />
      <GapAnalysisSection data={data} />
      <PatchOutputSection data={data} />
      <PatchSimulationSection data={data} />

      <div className="rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-400">Reference · 경쟁 환경 참고 근거</p>
        <p className="mt-1 break-keep text-sm leading-relaxed text-slate-600">
          아래 6개 AI 사각지대 진단·실제 AI 인용 출처 X-Ray·1위 탈환 처방전은 첫 화면의 브랜드 순위표가 아니라,{" "}
          <b className="text-slate-800">“왜 이 질문·이 출처 유형을 먼저 패치해야 하는지”를 뒷받침하는 경쟁 환경 참고 근거</b>입니다.
          이 업종에서 AI가 어느 채널을 인용하고 어떤 브랜드가 앞서 있는지 확인하고, 위 패치의 우선순위를 정하는 데 함께 쓰세요.
        </p>
      </div>

      <BlindSpotSection data={diagnosis} />
      <CitationsSection data={diagnosis} />
      <PrescriptionSection data={diagnosis} />
      <ShareSection
        data={diagnosis}
        draft={patch.manuscript.before}
        reportText={patch.reportText}
        weekLabel={patch.week?.short ?? diagnosis.meta.weekStart}
      />

      <div className="border-t border-slate-200 pt-6 text-center text-[11px] leading-relaxed text-slate-400">
        리포트 데이터 출처:{" "}
        <a
          href="https://www.genrank.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-extrabold text-slate-600 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-700"
        >
          출처: GenRank.com
        </a>{" "}
        · GenRank API v2 한국어 인덱스 · GenRank 측정 주차 {patch.week?.short ?? diagnosis.meta.weekStart} · 방법론 v
        {diagnosis.meta.methodologyVersion} · 자동 생성 시각{" "}
        {new Date(diagnosis.meta.generatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
      </div>
    </div>
  );
}
