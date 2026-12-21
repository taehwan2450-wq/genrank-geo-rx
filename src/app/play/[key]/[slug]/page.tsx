import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ChallengePlay from "@/components/ChallengePlay";
import { ArrowUpRightIcon } from "@/components/Icons";
import { buildQuestionChallenge, listChallengeParams } from "@/lib/challenge";
import { genrankDisplayUrl } from "@/lib/links";
import { ogImageMeta } from "@/lib/og";

/**
 * 「친구에게 이 문제 도전장 보내기」 고정 주소 페이지 (v9).
 * GET /play/{업종 key}/{질문 슬러그} — 예시 4개 업종의 모든 질문을 빌드 타임에 정적 생성한다.
 * 같은 질문에 카드가 여러 개면 ?c=N( client )으로 골라 같은 문제·같은 결과를 유지한다.
 */
export async function generateStaticParams() {
  return listChallengeParams();
}

export async function generateMetadata({ params }: { params: Promise<{ key: string; slug: string }> }): Promise<Metadata> {
  const { key, slug } = await params;
  const challenge = await buildQuestionChallenge(key, slug);
  if (!challenge) return { title: "AI 인용 도전장 | GEO Patch Studio" };
  const title = `“${challenge.questionText}” AI 인용 감별 도전장 — 3지선다 | GEO Patch Studio`;
  const description = `${challenge.categoryName} 업종 GenRank ${challenge.weekLabel} 실측 AI 답변 중 실제로 인용한 문장을 가려내는 3지선다 도전장. 고르면 인용 AI 채널·출처 도메인·근거 원문·내 감별 점수 카드(무작위 추측 대비 상위 %)가 열립니다. 출처: GenRank.com`;
  const ogParams = {
    title: `“${challenge.questionText}” AI 인용 감별 도전장`,
    sub: `${challenge.categoryName} · ${challenge.weekLabel} 실측 GenRank AI 답변 중 “실제로 인용한 문장”은? 3지선다에 도전해 보세요.`,
    badge: `${challenge.categoryName} · 3지선다 도전장`,
    kicker: "일일 AI 인용 블라인드 문장 게임",
    foot: `데이터 출처: GenRank.com · 측정 주차 ${challenge.weekLabel}`,
  };
  return {
    title,
    description,
    alternates: { canonical: `/play/${key}/${slug}` },
    openGraph: { title, description, type: "website", locale: "ko_KR", url: `/play/${key}/${slug}`, images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title, description, images: ogImageMeta(ogParams).map((img) => img.url) },
  };
}

export default async function PlayChallengePage({ params }: { params: Promise<{ key: string; slug: string }> }) {
  const { key, slug } = await params;
  const challenge = await buildQuestionChallenge(key, slug);
  if (!challenge) notFound();
  const { cards } = challenge;

  return (
    <div className="min-h-screen text-stone-900">
      <header className="no-print sticky top-0 z-30 border-b border-stone-900 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEO Patch Studio 홈">
            <span className="flex h-8 w-8 items-center justify-center border border-stone-100/60 font-mono text-[11px] font-black tracking-tight text-stone-100">GP</span>
            <span className="leading-tight">
              <span className="display-serif block text-[15px] font-black tracking-tight text-stone-50">GEO Patch Studio</span>
              <span className="hidden text-[10px] font-medium text-stone-400 sm:block">일일 AI 인용 블라인드 문장 게임 & 도전장 · GenRank 공모전 개발 트랙 0197</span>
            </span>
          </Link>
          <Link href="/" className="shrink-0 rounded px-2.5 py-1.5 text-[11px] font-bold text-stone-200 transition hover:bg-stone-800">
            오늘의 문제 풀기 →
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        <p className="flex flex-wrap items-center gap-x-2 text-[10.5px] font-semibold text-stone-500">
          <Link href="/" className="hover:text-orange-800">홈</Link>
          <span>/</span>
          <Link href={`/c/${key}`} className="hover:text-orange-800">{challenge.categoryName} 예시 리포트</Link>
          <span>/</span>
          <span className="font-bold text-stone-700">AI 인용 감별 도전장</span>
        </p>

        <div className="mt-2 paper-grid">
          <p className="inline-flex items-center border border-orange-700 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-orange-800">
            도전장 · {challenge.categoryName} · 측정 주차 {challenge.weekLabel}
          </p>
          <h1 className="display-serif mt-2 break-keep text-[1.75rem] font-black leading-[1.15] tracking-tight text-stone-950 sm:text-[2.4rem]">
            친구가 보낸 문제 — <span className="text-orange-700">AI가 실제로 인용한 문장</span>은?
          </h1>
        </div>

        <ChallengePlay
          categoryKey={challenge.categoryKey}
          categoryName={challenge.categoryName}
          slug={challenge.slug}
          questionHref={challenge.questionHref}
          weekLabel={challenge.weekLabel}
          cards={cards}
        />

        <section className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-stone-300 pt-4 text-[11.5px]">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded bg-stone-900 px-4 text-xs font-extrabold text-stone-50 transition hover:bg-orange-800">
            홈에서 매일 새 3지선다 풀기 <ArrowUpRightIcon className="h-3 w-3" />
          </Link>
          <Link href={`/c/${key}`} className="inline-flex min-h-11 items-center font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
            {challenge.categoryName} 예시 리포트 보기
          </Link>
          <a href={challenge.questionHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">
            GenRank 질문 원문 <span className="font-mono text-[10px] font-medium text-stone-500">{genrankDisplayUrl(challenge.questionHref)}</span> <ArrowUpRightIcon className="h-3 w-3" />
          </a>
          <Link href="/design" className="inline-flex min-h-11 items-center font-semibold text-stone-600 underline decoration-stone-300 underline-offset-2">
            디자인 시스템 · 화면 스크린샷
          </Link>
        </section>

        <p className="mt-6 border-t border-stone-300 pt-4 text-[11px] leading-relaxed text-stone-500">
          같은 도전장 주소는 누구에게나 같은 질문·같은 보기·같은 정답을 줍니다(GenRank 2026-52주 실측 응답 고정, 서버 하드코딩 없음).
          점수 카드의 “무작위 추측 대비 상위 %”는 3지선다 무작위 추측(정답 확률 1/3) 기준 이항분포 꼬리확률로 계산합니다.
          데이터 출처:{" "}
          <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-bold text-stone-800 underline decoration-orange-300 underline-offset-2">
            출처: GenRank.com
          </a>{" "}
          · GenRank 공모전 개발 트랙 참가번호 0197 · 본 서비스는 GenRank.com 공식 사이트가 아닌 공모전 출품 웹앱입니다.
        </p>
      </main>
    </div>
  );
}
