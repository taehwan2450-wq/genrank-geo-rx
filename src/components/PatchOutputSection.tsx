"use client";

import { genrankQuestionUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import { ArrowUpRightIcon, CheckIcon, FileTextIcon, LayersIcon, SparklesIcon } from "./Icons";
import { CopyButton, Pill, SectionHeading, cn } from "./ui";

export default function PatchOutputSection({ data }: { data: PatchApiResponse }) {
  const { patch, diagnosis } = data;
  const { jsonLd, manuscript } = patch;
  const realQuestions = patch.questionCoverage.items.filter((item) => !item.synthetic);
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);
  const fullPatchText = [
    `# ${manuscript.titleSuggestion}`,
    "",
    "## 1) 홈페이지 <head>용 JSON-LD",
    jsonLd.code,
    "",
    "## 2) 네이버 블로그·티스토리 구조화 원고 (After)",
    manuscript.after,
    "",
    "※ 데이터 출처: GenRank.com — 측정 주차 " + (patch.week?.short ?? "–"),
  ].join("\n");

  return (
    <section id="section-patch" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="03"
        title="원클릭 AI 인용 패치 — JSON-LD + Before → After 원고"
        subtitle={
          patch.exampleFilled
            ? "예시 브랜드(주소·전화·영업시간·가격·강점)의 예시 값으로 빈 자리를 채운 실제 발행 샘플입니다. 내 초안을 채점하면 내 정보를 모르는 자리만 [대괄호] 안내로 남고, 그 자리만 바꾸면 됩니다."
            : "분석 결과를 그대로 복사해 붙여넣을 수 있는 패치 산출물입니다. [대괄호] 자리만 실제 주소·가격·영업시간으로 바꾸면 됩니다."
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Pill className="bg-orange-50 text-orange-700 ring-orange-200">
          <LayersIcon className="h-3.5 w-3.5" /> JSON-LD {jsonLd.schemaType} + FAQPage
        </Pill>
        <Pill className="bg-emerald-50 text-emerald-700 ring-emerald-200">
          <SparklesIcon className="h-3.5 w-3.5" /> 실제 GenRank 질문 {jsonLd.faqCount}개 반영
        </Pill>
        <Pill className="bg-amber-50 text-amber-700 ring-amber-200">
          <FileTextIcon className="h-3.5 w-3.5" /> 패치 원고 +{manuscript.addedBlocks.length}개 블록
        </Pill>
        {patch.exampleFilled && (
          <Pill className="bg-stone-100 text-stone-700 ring-stone-300">
            <CheckIcon className="h-3.5 w-3.5" /> 예시 값으로 채운 샘플 (대괄호 없음)
          </Pill>
        )}
        <div className="ml-auto">
          <CopyButton
            text={fullPatchText}
            label="JSON-LD + 원고 전체 복사"
            copiedLabel="전체 패치 복사됨"
            variant="dark"
            className="px-4 py-2 text-xs"
          />
        </div>
      </div>

      {/* JSON-LD */}
      <article className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900">
              패치 1 · 홈페이지 <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[12px]">&lt;head&gt;</code>용 JSON-LD
            </h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
              Schema.org <b className="text-slate-600">{jsonLd.schemaType}</b> + <b className="text-slate-600">FAQPage</b> — GenRank에 실제로 측정된 질문을 그대로
              FAQ 구조화 데이터로 넣었습니다.
            </p>
          </div>
          <CopyButton text={jsonLd.code} label="JSON-LD 복사" copiedLabel="JSON-LD 복사됨" className="shrink-0 px-4 py-2 text-xs" />
        </div>
        <div className="grid gap-0 lg:grid-cols-[1fr_300px]">
          <pre className="max-h-[30rem] overflow-auto whitespace-pre-wrap break-words bg-slate-950 px-4 py-4 font-mono text-[11.5px] leading-relaxed text-emerald-100">
            {jsonLd.code}
          </pre>
          <div className="border-t border-slate-100 bg-slate-50/60 p-4 lg:border-l lg:border-t-0">
            <ul className="space-y-2">
              {jsonLd.notes.map((note) => (
                <li key={note} className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600">
                  <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-stone-200 pt-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">FAQ 질문의 GenRank 원문</p>
              <ul className="mt-1.5 space-y-1">
                {realQuestions.slice(0, 6).map((item) => (
                  <li key={item.slug} className="text-[11px]">
                    <a
                      href={genrankQuestionUrl(item.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-0.5 font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900"
                    >
                      <span>“{item.text}”</span>
                      <ArrowUpRightIcon className="mt-0.5 h-3 w-3 shrink-0" />
                    </a>
                  </li>
                ))}
                {weekUrl && (
                  <li className="pt-1 text-[11px]">
                    <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
                      GenRank {patch.week?.isoLabel ?? ""} × {diagnosis.category.name} 에디션에서 측정값 보기 <ArrowUpRightIcon className="h-3 w-3" />
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </article>

      {/* Before → After 원고 */}
      <article className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900">패치 2 · 네이버 블로그·티스토리용 구조화 원고 패치본 (Before → After)</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
              원문 초안은 그대로 두고, 누락 질문 Q&amp;A·핵심 요약·기본 정보 표·비교 기준·근거 문장을 앞뒤에 붙인 ‘그대로 발행 가능한’ 버전입니다.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <CopyButton text={manuscript.titleSuggestion} label="제목 복사" copiedLabel="제목 복사됨" className="text-xs" />
            <CopyButton
              text={manuscript.after}
              label="패치 원고 복사"
              copiedLabel="패치 원고 복사됨"
              variant="dark"
              className="px-4 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-100 bg-orange-50/40 px-5 py-3">
          {manuscript.addedBlocks.map((block) => (
            <span key={block.title} title={block.detail} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-orange-700 ring-1 ring-inset ring-orange-100">
              + {block.title}
            </span>
          ))}
        </div>

        <div className="grid gap-0 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
          <div className="border-b border-slate-100 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between px-5 py-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-500">
                <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-black text-slate-600">BEFORE</span> 발행 전 초안
              </p>
              <span className="text-[10px] font-semibold text-slate-400">{manuscript.before.length.toLocaleString("ko-KR")}자</span>
            </div>
            <pre className="max-h-[34rem] overflow-y-auto whitespace-pre-wrap break-words bg-slate-50/70 px-5 pb-5 font-sans text-[12.5px] leading-relaxed text-slate-600">
              {manuscript.before}
            </pre>
          </div>
          <div>
            <div className="flex items-center justify-between px-5 py-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-orange-700">
                <span className="rounded-md bg-orange-600 px-1.5 py-0.5 text-[10px] font-black text-white">AFTER</span> 구조화 패치본
              </p>
              <span className="text-[10px] font-semibold text-orange-400">{manuscript.after.length.toLocaleString("ko-KR")}자</span>
            </div>
            <pre className="max-h-[34rem] overflow-y-auto whitespace-pre-wrap break-words bg-orange-50/30 px-5 pb-5 font-sans text-[12.5px] leading-relaxed text-slate-800">
              {manuscript.after}
            </pre>
          </div>
        </div>
      </article>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {manuscript.addedBlocks.map((block, index) => (
          <div key={block.title} className={cn("card p-4")}>
            <p className="text-[10px] font-extrabold tracking-[0.14em] text-orange-400">PATCH {index + 1}</p>
            <p className="mt-1 text-xs font-extrabold text-slate-900">{block.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{block.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
