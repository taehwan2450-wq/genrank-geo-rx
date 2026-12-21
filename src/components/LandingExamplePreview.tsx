import Link from "next/link";
import { fmtPct } from "@/lib/labels";
import { genrankCategoryUrl, genrankQuestionUrl, genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import { summarizeWeeklyChange } from "@/lib/weekly";
import { slimDiagnosisForLab } from "@/lib/lab";
import { ArrowUpRightIcon } from "./Icons";
import CitationLab from "./CitationLab";
import CompetitorReverse from "./CompetitorReverse";
import FindingsSection from "./FindingsSection";
import UrlAuditSection from "./UrlAuditSection";
import sampleSiteAuditRaw from "@/data/site-audit-sample.json";
import type { SiteAuditResult } from "@/lib/types";

/**
 * 홈 첫 화면(서버 렌더 HTML)에 실제 예시 채점·패치 결과를 그대로 보여 주는 미리보기.
 * 예시 스냅샷(치과 · 미소플러스치과)을 실제 채점 엔진으로 계산한 값이며, 클릭 없이도 보인다.
 */
export default function LandingExamplePreview({ payload }: { payload: PatchApiResponse }) {
  const { diagnosis, patch } = payload;
  const category = diagnosis.category;
  const missing = patch.questionCoverage.missing;
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, category.key);
  const weekly = summarizeWeeklyChange(diagnosis);
  const afterLines = patch.manuscript.after.split("\n").slice(0, 12);
  const jsonLines = patch.jsonLd.code.split("\n").slice(0, 16).join("\n");
  const topQuestions = patch.questionCoverage.items.slice(0, 5);
  const sampleSiteAudit = sampleSiteAuditRaw as unknown as SiteAuditResult;

  return (
    <>
    {/* v7 첫 화면: 입력란 바로 아래에서 만져 보는 AI 인용 쟁탈 실험실(서버 렌더 + 클라이언트 토글) */}
    <div className="mt-10 sm:mt-14">
      <CitationLab
        diagnosis={slimDiagnosisForLab(diagnosis)}
        initialDraft={patch.manuscript.before}
        facts={payload.exampleFacts}
        weekLabel={patch.week?.isoLabel}
      />
    </div>

    <div className="mt-10 sm:mt-12">
      <CompetitorReverse diagnosis={diagnosis} patch={patch} />
    </div>

    <div className="mt-10 sm:mt-12">
      <FindingsSection diagnosis={diagnosis} />
    </div>

    <section id="example-result" className="mt-10 scroll-mt-24 sm:mt-12">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone-900 pb-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">실제 예시 결과 · 서버에서 실제로 채점한 값</p>
          <h2 className="display-serif mt-1 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
            치과 · {diagnosis.brand.name} 예시 초안 → <span className="text-orange-700">{patch.score.total}점에서 {patch.simulation.after.total}점</span>으로
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold text-stone-600">
          <span className="border border-stone-400 px-2 py-1">예시 스냅샷 · {diagnosis.meta.capturedAt ? diagnosis.meta.capturedAt.slice(0, 10) : diagnosis.meta.weekStart} 캡처</span>
          <a href={genrankCategoryUrl(category.key)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 border border-stone-400 px-2 py-1 text-stone-800 hover:border-orange-700 hover:text-orange-800">
            GenRank 치과 페이지 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
          {weekUrl && (
            <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 border border-stone-400 px-2 py-1 text-stone-800 hover:border-orange-700 hover:text-orange-800">
              GenRank {patch.week?.isoLabel ?? "측정 주차"} 에디션 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* 측정 주차 옆에서 전주 대비 변화와 6개 AI 채널 차이를 함께 읽는다 */}
      <div className="mt-3 grid gap-0 border border-stone-900 sm:grid-cols-[15rem_1fr]">
        <div className="bg-stone-900 px-3 py-2 text-stone-50">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-300">
            측정 주차 {patch.week?.isoLabel ?? diagnosis.meta.weekStart} ({patch.week?.basisDate ?? diagnosis.meta.weekStart} 기준)
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-stone-300">전주 {weekly.previousLabel ?? "–"}와 나란히 읽기</p>
        </div>
        <div className="px-3 py-2">
          <p className="break-keep text-xs font-extrabold leading-relaxed text-stone-950">{weekly.detailLine}</p>
          <p className="mt-1 break-keep text-[11px] font-semibold leading-relaxed text-stone-700">
            {weekly.brandLine}
            {weekly.channelLine ? ` · ${weekly.channelLine}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        {/* 채점 결과 */}
        <div className="card p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">지금 초안 AI 인용 적합도</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="display-serif text-5xl font-black leading-none text-stone-950 tnum">{patch.score.total}</span>
                <span className="text-xs font-bold text-stone-500">/ 100점</span>
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-xs font-black text-rose-800">{patch.score.grade}등급</span>
              </p>
              <p className="mt-1 text-xs font-bold text-stone-700">{patch.score.gradeLabel}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">패치 후 예상</p>
              <p className="mt-1 flex items-baseline justify-end gap-2">
                <span className="display-serif text-4xl font-black leading-none text-emerald-700 tnum">{patch.simulation.after.total}</span>
                <span className="text-xs font-bold text-stone-500">/ 100점</span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-black text-emerald-800">{patch.simulation.after.grade}등급</span>
              </p>
              <p className="mt-1 text-xs font-bold text-emerald-700">+{patch.simulation.gain}점 상승 예상</p>
            </div>
          </div>

          <p className="mt-3 border-t border-stone-200 pt-3 text-xs leading-relaxed text-stone-700">{patch.score.verdict}</p>

          <dl className="mt-4 space-y-2">
            {patch.dimensions.map((dimension) => {
              const pct = Math.round((dimension.score / dimension.max) * 100);
              return (
                <div key={dimension.key} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
                  <dt className="text-xs font-bold text-stone-800">{dimension.label}</dt>
                  <dd className="font-mono text-xs font-black text-stone-900 tnum">
                    {dimension.score}
                    <span className="font-semibold text-stone-400">/{dimension.max}</span>
                  </dd>
                  <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-stone-200">
                    <div className="h-full bg-orange-700" style={{ width: `${Math.max(2, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </dl>

          <div className="mt-4 border-t border-stone-200 pt-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
              누락 질문 {missing.length}개 · 선호 출처 유형 구조 적합도 {patch.typeFit.fitPct}%
            </p>
            <ul className="mt-2 space-y-1.5">
              {missing.slice(0, 3).map((item) => (
                <li key={item.slug} className="text-xs leading-snug text-stone-800">
                  <span className="mr-1.5 rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-800">누락</span>
                  “{item.text}”
                  <span className="text-stone-500"> — 빠진 키워드 {item.missing.join(", ")}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-stone-500">
              최다 인용 유형은 <b className="text-stone-800">{patch.typeFit.topTypeLabel}</b> ({fmtPct(patch.typeFit.items[0]?.share ?? 0, 1)})입니다. 이 유형이 요구하는 질문형 소제목·목록·표·수치 구조가 초안에 부족했습니다.
            </p>
          </div>
        </div>

        {/* 패치 산출물 */}
        <div className="flex flex-col gap-4">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-2.5">
              <p className="text-xs font-extrabold text-stone-950">
                패치 1 · 홈페이지 head용 JSON-LD <span className="font-mono text-[10px] font-semibold text-stone-500">FAQPage + {patch.jsonLd.schemaType} · 실제 질문 {patch.jsonLd.faqCount}개</span>
                {patch.exampleFilled && <span className="ml-1.5 inline-block bg-orange-700 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">예시 값으로 채움</span>}
              </p>
              <Link href="/c/services-health-dental#section-patch" className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
                전체 코드 보기 <ArrowUpRightIcon className="h-3 w-3" />
              </Link>
            </div>
            <pre className="max-h-60 overflow-hidden whitespace-pre-wrap break-words bg-stone-900 px-4 py-3 font-mono text-[10.5px] leading-relaxed text-stone-100">{jsonLines}{"\n…"}</pre>
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-2.5">
              <p className="text-xs font-extrabold text-stone-950">
                패치 2 · 네이버 블로그·티스토리 구조화 원고 패치본 <span className="font-mono text-[10px] font-semibold text-stone-500">Before → After</span>
              </p>
              <Link href="/c/services-health-dental#section-patch" className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
                전체 원고 보기 <ArrowUpRightIcon className="h-3 w-3" />
              </Link>
            </div>
            <pre className="max-h-56 overflow-hidden whitespace-pre-wrap break-words bg-[#fbf9f3] px-4 py-3 font-sans text-[11px] leading-relaxed text-stone-800">{afterLines.join("\n")}{"\n…"}</pre>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone-300 pt-3 text-[11px]">
            <Link href="/c/services-health-dental" className="inline-flex items-center gap-1 rounded bg-stone-900 px-3 py-2 font-extrabold text-stone-50 hover:bg-orange-800">
              치과 예시 전체 리포트 보기 <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </Link>
            {topQuestions.slice(0, 2).map((question) => (
              <Link key={question.slug} href={`/q/${category.key}/${question.slug}`} className="font-semibold text-stone-700 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                질문 패치: “{question.text.slice(0, 18)}…”
              </Link>
            ))}
            <a href={genrankQuestionUrl(topQuestions[0]?.slug ?? "")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-stone-700 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
              GenRank 질문 페이지 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-stone-500">
        위 수치는 서버에서 실제 채점 엔진(`src/lib/patch.ts`)으로 예시 초안을 채점한 결과입니다. 측정 주차 {patch.week?.short ?? "–"} · 데이터 출처:{" "}
        <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-bold text-stone-800 underline decoration-orange-300 underline-offset-2">
          출처: GenRank.com
        </a>{" "}
        (GenRank 공개 API v2 한국어 인덱스)
      </p>
    </section>
    <div className="mt-10 border-t border-stone-300 pt-8">
      <p className="mb-3 max-w-3xl break-keep text-xs leading-relaxed text-stone-600">
        <b className="text-stone-900">실제 URL 크롤 검사 예시</b> — 위 “04 내 홈페이지 URL” 칸에 주소를 넣으면 서버가 그 페이지 HTML을 직접 받아와 메타·JSON-LD·FAQ 구조를 검사하고 GenRank 질문·인용 도메인과 대조합니다. 아래는 이 사이트 자신의 홈페이지({sampleSiteAudit.host})를 같은 엔진으로 크롤한 실제 예시입니다(2026-12-21 캡처, {sampleSiteAudit.score}/100점).
      </p>
      <UrlAuditSection audit={sampleSiteAudit} diagnosis={diagnosis} compact anchor="url-audit-sample" />
    </div>
    </>
  );
}
