import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { genrankCategoryUrl, genrankQuestionUrl, genrankWeekUrl } from "@/lib/links";
import { ogImageMeta } from "@/lib/og";
import { buildExamplePayload, faqFromJsonLd, listExampleQuestions, type ExampleQuestionEntry } from "@/lib/exampleData";

export async function generateStaticParams() {
  const entries = await listExampleQuestions();
  return entries.map((entry) => ({ key: entry.key, slug: entry.slug }));
}

async function findEntry(key: string, slug: string): Promise<{ entry: ExampleQuestionEntry; siblings: ExampleQuestionEntry[] } | null> {
  const all = await listExampleQuestions();
  const entry = all.find((item) => item.key === key && item.slug === slug);
  if (!entry) return null;
  return { entry, siblings: all.filter((item) => item.key === key && item.slug !== slug) };
}

export async function generateMetadata({ params }: { params: Promise<{ key: string; slug: string }> }): Promise<Metadata> {
  const { key, slug } = await params;
  const found = await findEntry(key, slug);
  if (!found) return { title: "질문별 패치 | GEO Patch Studio" };
  const { entry } = found;
  const title = `“${entry.text}” AI 인용 패치 답변 — ${entry.categoryName} | GEO Patch Studio`;
  const description = `${entry.categoryName} 업종에서 GenRank에 실제로 측정된 AI 질문 “${entry.text}”. 예시 초안(${entry.brand}) 커버 여부: ${entry.covered ? "커버" : "누락"}${entry.missing.length > 0 ? ` — 빠진 키워드 ${entry.missing.join(", ")}` : ""}. 이 질문에 답하도록 만든 FAQ 패치 답변과 원고 패치 보기. 출처: GenRank.com`;
  const ogParams = {
    title: `“${entry.text}” AI 인용 패치 답변`,
    sub: `${entry.categoryName} · ${entry.brand} 예시 초안 ${entry.covered ? "커버" : "누락"}${entry.missing.length > 0 ? ` (빠진 키워드: ${entry.missing.join(", ")})` : ""} — 이 질문에 답하는 FAQ·원고 패치.`,
    badge: entry.covered ? "이미 커버" : "누락 질문",
    kicker: `${entry.categoryName} · 질문별 패치 노트`,
    foot: "데이터 출처: GenRank.com · 실제 AI 질문",
  };
  return {
    title,
    description,
    alternates: { canonical: `/q/${key}/${slug}` },
    openGraph: { title, description, type: "website", locale: "ko_KR", url: `/q/${key}/${slug}`, images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title, description, images: ogImageMeta(ogParams).map((img) => img.url) },
  };
}

export default async function QuestionPage({ params }: { params: Promise<{ key: string; slug: string }> }) {
  const { key, slug } = await params;
  const found = await findEntry(key, slug);
  if (!found) notFound();
  const { entry, siblings } = found;
  const payload = await buildExamplePayload(key);
  if (!payload) notFound();
  const { diagnosis, patch } = payload;
  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);
  const faq = faqFromJsonLd(patch.jsonLd.json);
  const answer = faq.find((item) => item.question === entry.text)?.answer ?? faq[0]?.answer ?? "";
  const questionItem = patch.questionCoverage.items.find((item) => item.slug === slug);
  const uncoveredSignals = patch.signals.filter((signal) => !signal.passed).slice(0, 4);

  return (
    <div className="min-h-screen text-stone-900">
      <header className="no-print sticky top-0 z-30 border-b border-stone-900 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEO Patch Studio 홈">
            <span className="flex h-8 w-8 items-center justify-center border border-stone-100/60 font-mono text-[11px] font-black text-stone-100">GP</span>
            <span className="leading-tight">
              <span className="display-serif block text-[15px] font-black tracking-tight text-stone-50">GEO Patch Studio</span>
              <span className="hidden text-[10px] font-medium text-stone-400 sm:block">질문별 AI 인용 패치 노트 · GenRank 공모전 개발 트랙 0197</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-stone-200">
            <Link href="/" className="underline decoration-orange-400 underline-offset-4 hover:text-orange-200">홈에서 내 초안 채점</Link>
            <Link href={`/c/${key}`} className="underline decoration-stone-600 underline-offset-4 hover:text-orange-200">{entry.categoryName} 예시 리포트</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
        <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500">
          <Link href="/" className="hover:text-orange-800">홈</Link>
          <span>/</span>
          <Link href={`/c/${key}`} className="font-semibold text-stone-700 hover:text-orange-800">{entry.categoryName} 예시 리포트</Link>
          <span>/</span>
          <span>질문별 패치</span>
        </p>

        <article className="mt-3 border-b border-stone-900 pb-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            GenRank 실제 AI 질문 · {entry.categoryName} · 측정 주차 {patch.week?.short ?? diagnosis.meta.weekStart}
          </p>
          <h1 className="display-serif mt-2 text-3xl font-black leading-snug tracking-tight text-stone-950 sm:text-4xl">“{entry.text}”</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="border border-stone-400 px-2 py-1 font-bold text-stone-700">{entry.intentLabel}</span>
            <span className={entry.covered ? "border border-emerald-600 px-2 py-1 font-bold text-emerald-800" : "border border-rose-500 px-2 py-1 font-bold text-rose-800"}>
              예시 초안({entry.brand}) {entry.covered ? "커버" : "누락"}
            </span>
            {entry.keywords.length > 0 && (
              <span className="text-stone-600">
                핵심 키워드: <b className="text-stone-900">{entry.keywords.join(", ")}</b>
                {entry.missing.length > 0 && <> · 빠진 키워드: <b className="text-rose-700">{entry.missing.join(", ")}</b></>}
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold">
            <a href={genrankQuestionUrl(slug)} target="_blank" rel="noopener noreferrer" className="text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
              GenRank 질문 페이지에서 이 질문의 순위·모델별 결과 보기 ↗
            </a>
            <a href={genrankCategoryUrl(key)} target="_blank" rel="noopener noreferrer" className="text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
              {entry.categoryName} 업종 페이지 ↗
            </a>
            {weekUrl && (
              <a href={weekUrl} target="_blank" rel="noopener noreferrer" className="text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-900">
                {patch.week?.isoLabel ?? "측정 주차"} 에디션 ↗
              </a>
            )}
          </div>
        </article>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="card p-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700">패치 답변 · 이 질문을 겨냥한 FAQ 초안</p>
            <h2 className="display-serif mt-1 text-lg font-black text-stone-950">AI가 인용하기 좋은 답변 형태</h2>
            <div className="mt-3 border-l-2 border-orange-600 bg-[#f7f2e7] px-4 py-3 text-sm leading-relaxed text-stone-800">{answer}</div>
            <p className="mt-2 text-[11px] leading-relaxed text-stone-500">
              {patch.exampleFilled
                ? `예시 브랜드(${diagnosis.brand.name})의 주소·전화·영업시간·가격·강점을 예시 값으로 채워 AI가 인용하기 좋은 답변 형태로 만든 예시입니다. 내 초안을 채점하면 내 정보를 모르는 자리만 [대괄호] 안내로 남습니다.`
                : "이 답변은 예시 초안의 사실 문장을 바탕으로 자동 생성한 초안입니다. [대괄호]를 실제 정보로 바꾸면 홈페이지 FAQPage JSON-LD와 네이버 블로그·티스토리 원고 패치에 그대로 들어갑니다."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/c/${key}#section-patch`} className="inline-flex items-center rounded bg-stone-900 px-3 py-2 text-xs font-extrabold text-stone-50 hover:bg-orange-800">
                {entry.categoryName} 전체 패치 리포트 보기 →
              </Link>
              <Link href={`/b/${key}/${entry.brand}`} className="inline-flex items-center rounded border border-stone-400 px-3 py-2 text-xs font-bold text-stone-800 hover:border-orange-700 hover:text-orange-800">
                {entry.brand} 예시 리포트
              </Link>
              <Link href="/" className="inline-flex items-center rounded border border-stone-400 px-3 py-2 text-xs font-bold text-stone-800 hover:border-orange-700 hover:text-orange-800">
                내 초안으로 채점하기
              </Link>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="card p-5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700">예시 채점에서 이 질문은</p>
              <p className="mt-1 text-sm font-extrabold text-stone-950">
                {questionItem?.covered ? "예시 초안이 이미 다루고 있습니다" : "예시 초안에서 누락된 질문입니다"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                {questionItem?.covered
                  ? `일치 키워드: ${questionItem.matched.join(", ") || "–"}`
                  : `빠진 키워드: ${questionItem?.missing.join(", ") || "–"} — 이 질문을 FAQ와 구조화 원고에 넣어 예시 점수가 ${patch.score.total}점에서 패치 후 ${patch.simulation.after.total}점으로 오릅니다.`}
              </p>
              {uncoveredSignals.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-stone-700">
                  {uncoveredSignals.map((signal) => (
                    <li key={signal.key}>
                      <b className="text-stone-900">{signal.label}</b>: {signal.hint}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">같은 업종의 다른 실제 질문</p>
              <ul className="mt-2 space-y-2">
                {siblings.map((sibling) => (
                  <li key={sibling.slug} className="flex items-start justify-between gap-2 text-xs leading-snug">
                    <Link href={`/q/${key}/${sibling.slug}`} className="font-bold text-stone-800 hover:text-orange-800">
                      “{sibling.text}”
                    </Link>
                    <span className={sibling.covered ? "shrink-0 text-[10px] font-bold text-emerald-700" : "shrink-0 text-[10px] font-bold text-rose-700"}>
                      {sibling.covered ? "커버" : "누락"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>

        <p className="mt-8 border-t border-stone-300 pt-4 text-[11px] leading-relaxed text-stone-500">
          데이터 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-bold text-stone-800 underline decoration-orange-300 underline-offset-2">
            출처: GenRank.com
          </a>{" "}
          (GenRank 공개 API v2 한국어 인덱스 · 측정 주차 {patch.week?.short ?? diagnosis.meta.weekStart}) · GenRank 공모전 개발 트랙 · 참가번호 0197
        </p>
      </main>
    </div>
  );
}
