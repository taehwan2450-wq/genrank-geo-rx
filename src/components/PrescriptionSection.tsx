"use client";

import { fmtDateKo } from "@/lib/labels";
import type { DiagnosisResponse, PrescriptionAction } from "@/lib/types";
import { CheckIcon, FileTextIcon, SparklesIcon, ZapIcon } from "./Icons";
import { CopyButton, Pill, SectionHeading, cn } from "./ui";

const PRIORITY_STYLES: Record<
  number,
  { ring: string; badge: string; bar: string; soft: string }
> = {
  1: {
    ring: "border-amber-300 ring-2 ring-amber-100",
    badge: "bg-amber-500 text-white",
    bar: "bg-amber-500",
    soft: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  2: {
    ring: "border-orange-200",
    badge: "bg-orange-600 text-white",
    bar: "bg-orange-500",
    soft: "bg-orange-50 text-orange-700 ring-orange-200",
  },
  3: {
    ring: "border-stone-200",
    badge: "bg-stone-600 text-white",
    bar: "bg-stone-500",
    soft: "bg-stone-50 text-stone-700 ring-stone-200",
  },
};

function ActionCard({ action }: { action: PrescriptionAction }) {
  const style = PRIORITY_STYLES[action.priority] ?? PRIORITY_STYLES[2];
  return (
    <article className={cn("print-break-inside-avoid overflow-hidden rounded-3xl border bg-white shadow-sm", style.ring)}>
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-base font-black shadow-sm", style.badge)}>
          {action.priority}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Pill className={style.soft}>{action.priority}순위 · {action.tag}</Pill>
          </div>
          <h3 className="mt-1.5 text-lg font-black leading-snug tracking-tight text-slate-900 sm:text-xl">{action.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{action.summary}</p>
        </div>
      </div>

      <div className="grid gap-5 px-5 py-5 sm:px-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              <ZapIcon className="h-3.5 w-3.5" /> 왜 지금인가
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{action.why}</p>
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">오늘 바로 할 일</p>
            <ol className="mt-2 space-y-2">
              {action.steps.map((step, index) => (
                <li key={index} className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 px-3 py-2 text-[13px] leading-relaxed text-slate-700">
                  <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white", style.bar)}>
                    {index + 1}
                  </span>
                  <span className="min-w-0">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-2">
          <div className={cn("rounded-2xl p-4 ring-1 ring-inset", style.soft)}>
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold">
              <CheckIcon className="h-3.5 w-3.5" /> 목표 KPI
            </p>
            <p className="mt-1.5 text-[13px] font-bold leading-relaxed">{action.kpi}</p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">근거 수치</p>
            <dl className="mt-2 grid grid-cols-2 gap-2">
              {action.evidence.map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 px-3 py-2">
                  <dt className="text-[10px] font-semibold text-slate-400">{item.label}</dt>
                  <dd className="mt-0.5 break-keep text-[12px] font-extrabold text-slate-800 tnum">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function PrescriptionSection({ data, exampleFilled = false }: { data: DiagnosisResponse; exampleFilled?: boolean }) {
  const { plan, questions, meta, category } = data;

  return (
    <section id="section-3" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="C"
        title="참고 처방전 — 1위 탈환 액션 & 복붙 템플릿"
        subtitle="인용 데이터에서 뽑은 우선순위 액션 3가지와, 오늘 그대로 올릴 수 있는 FAQ·소개글·비교형 답변 초안입니다. (경쟁 환경 참고 근거 · 위 03단계 패치와 함께 쓰세요)"
      />

      {questions.length > 0 && (
        <div className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              이 업종에서 AI에 실제로 들어오는 질문
            </h3>
            <Pill className="bg-slate-100 text-slate-600 ring-slate-200">
              GenRank.com 질문 데이터 · {questions.length}개
            </Pill>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {questions.slice(0, 6).map((question) => (
              <li
                key={question.slug}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
              >
                <span className="shrink-0 rounded-full bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-orange-600">
                  {question.intentLabel}
                </span>
                <span className="truncate">“{question.text}”</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-slate-400">
            이런 질문의 제목·소제목을 그대로 콘텐츠에 녹이면 AI가 질문과 문서를 연결하기 쉬워집니다.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {plan.actions.map((action) => (
          <ActionCard key={action.priority} action={action} />
        ))}
      </div>

      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
              <FileTextIcon className="h-5 w-5 text-orange-500" /> 복붙 템플릿
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              {exampleFilled
                ? "예시 브랜드의 예시 값으로 채운 템플릿입니다. 내 가게 정보로 바꿔 공식 페이지·블로그·플레이스에 올리세요. 내 초안을 채점하면 자리표시자 [대괄호] 안내가 나옵니다."
                : "[대괄호]를 실제 정보로 바꿔 공식 페이지·블로그·플레이스에 올리세요. 오른쪽 위 버튼으로 한 번에 복사됩니다."}
            </p>
          </div>
          <Pill className="bg-emerald-50 text-emerald-700 ring-emerald-200">
            <SparklesIcon className="h-3 w-3" /> {plan.templates.length}개 자동 생성
          </Pill>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {plan.templates.map((template) => (
            <article key={template.id} className="print-break-inside-avoid flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
                <div className="min-w-0">
                  <h4 className="text-sm font-extrabold text-slate-900">{template.title}</h4>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{template.description}</p>
                </div>
                <CopyButton text={template.text} label="복사" copiedLabel="복사됨" className="shrink-0" />
              </div>
              <pre className="max-h-[26rem] flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-b-2xl bg-slate-50/70 px-4 py-4 font-sans text-[12.5px] leading-relaxed text-slate-700">
                {template.text}
              </pre>
            </article>
          ))}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-400">
        템플릿은 {fmtDateKo(meta.weekStart)} 주간 {category.name} 카테고리의 GenRank.com 공개 데이터를 바탕으로 자동 초안을 만들었습니다.
        실제 브랜드 정보(주소·가격·영업시간 등)는 {exampleFilled ? "내 가게 정보로 바꿔" : "[대괄호] 자리에 넣어"} 주세요. · 출처:{" "}
        <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-500 underline-offset-2 hover:underline">
          GenRank.com
        </a>
      </p>
    </section>
  );
}
