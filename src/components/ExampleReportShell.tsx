import Link from "next/link";
import { genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import { summarizeWeeklyChange } from "@/lib/weekly";
import ResultView from "./ResultView";

/** /c/[key] · /b/[key]/[brand] 정적 예시 리포트의 공통 껍데기 (서버 렌더) */
export default function ExampleReportShell({ payload, kindLabel }: { payload: PatchApiResponse; kindLabel: string }) {
  const { diagnosis, patch } = payload;
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);
  const weekly = summarizeWeeklyChange(diagnosis);
  const realQuestions = patch.questionCoverage.items.filter((item) => !item.synthetic);

  return (
    <div className="min-h-screen text-stone-900">
      <header className="no-print sticky top-0 z-30 border-b border-stone-900 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEO Patch Studio 홈">
            <span className="flex h-8 w-8 items-center justify-center border border-stone-100/60 font-mono text-[11px] font-black text-stone-100">GP</span>
            <span className="leading-tight">
              <span className="display-serif block text-[15px] font-black tracking-tight text-stone-50">GEO Patch Studio</span>
              <span className="hidden text-[10px] font-medium text-stone-400 sm:block">내 글·홈페이지 AI 인용 패치 스튜디오 · GenRank 공모전 개발 트랙 0197</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-stone-200">
            <Link href="/" className="underline decoration-orange-400 underline-offset-4 hover:text-orange-200">홈에서 내 초안 채점</Link>
            <Link href="/#example-result" className="hidden underline decoration-stone-600 underline-offset-4 hover:text-orange-200 sm:inline">예시 결과</Link>
            <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="underline decoration-stone-600 underline-offset-4 hover:text-orange-200">
              GenRank.com ↗
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
        <div className="mb-8 rounded-xl border border-stone-300 bg-[#fbf9f3] px-5 py-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            {kindLabel} · 고정 주소 페이지 · 측정 주차 {patch.week?.short ?? diagnosis.meta.weekStart}
          </p>
          <p className="mt-1 break-keep text-[11px] font-semibold leading-relaxed text-stone-700">
            주간 변화 읽기 — {weekly.detailLine} · {weekly.brandLine}
            {weekly.channelLine ? ` · ${weekly.channelLine}` : ""}
          </p>
          {patch.exampleFilled && (
            <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
              이 예시 페이지의 패치 산출물(JSON-LD·원고·FAQ)은 대괄호 자리표시자 대신 예시 브랜드의 예시 값(주소·전화·영업시간·가격·강점)을 채워 보여 줍니다.
            </p>
          )}
          <h1 className="display-serif mt-1 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
            {diagnosis.category.name} · {diagnosis.brand.name} — AI 인용 적합도 {patch.score.total}점 → 패치 후 예상 {patch.simulation.after.total}점
          </h1>
          <p className="mt-1.5 max-w-3xl break-keep text-xs leading-relaxed text-stone-600">
            예시 스냅샷({diagnosis.meta.capturedAt ? diagnosis.meta.capturedAt.slice(0, 10) : diagnosis.meta.weekStart} 캡처)의 실제 질문·인용 데이터로 채점·패치 엔진을 돌린 결과를 서버에서 그대로 렌더링한 페이지입니다.
            내 초안으로 직접 채점·패치하려면 <Link href="/" className="font-bold text-stone-900 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">홈에서 업종·초안 입력</Link>.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-200 pt-2.5 text-[11px] text-stone-500">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-400">GenRank.com 데이터 원문</span>
            <a href={genrankCategoryUrl(diagnosis.category.key)} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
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
            <span className="hidden text-stone-300 sm:inline">|</span>
            {realQuestions.slice(0, 3).map((question) => (
              <span key={question.slug} className="inline-flex items-center gap-1">
                <Link href={`/q/${diagnosis.category.key}/${question.slug}`} className="font-semibold text-stone-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                  질문 “{question.text.slice(0, 16)}…”
                </Link>
                <a href={genrankQuestionUrl(question.slug)} target="_blank" rel="noopener noreferrer" className="text-orange-800">↗</a>
              </span>
            ))}
          </div>
        </div>

        <ResultView data={payload} />
      </main>

      <footer className="border-t-2 border-stone-900 bg-stone-900 text-stone-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-[11px] sm:px-6">
          <span>© 2026 GEO Patch Studio · GenRank 공모전 개발 트랙 · 참가번호 0197 · 데이터 출처: GenRank.com</span>
          <Link href="/" className="font-bold text-stone-100 underline decoration-orange-400 underline-offset-4 hover:text-orange-300">내 초안 채점하러 가기 →</Link>
        </div>
      </footer>
    </div>
  );
}
