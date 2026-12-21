"use client";

import type { DiagnosisResponse } from "@/lib/types";
import BlindSpotSection from "./BlindSpotSection";
import CitationsSection from "./CitationsSection";
import PrescriptionSection from "./PrescriptionSection";
import ResultHeader from "./ResultHeader";
import ShareSection from "./ShareSection";

export default function ResultView({ data }: { data: DiagnosisResponse }) {
  return (
    <div className="space-y-12 sm:space-y-16">
      <ResultHeader data={data} />
      <BlindSpotSection data={data} />
      <CitationsSection data={data} />
      <PrescriptionSection data={data} />
      <ShareSection data={data} />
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
        · GenRank API v2 한국어 인덱스 · {data.meta.weekStart} 주간 · 방법론 v{data.meta.methodologyVersion} · 자동 생성 시각{" "}
        {new Date(data.meta.generatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
      </div>
    </div>
  );
}
