import type { Metadata } from "next";
import { Suspense } from "react";
import { BubbleBoardView, EmptyBoard } from "@/components/bubble/BubbleBoardView";
import {
  BUBBLE_SITE,
  CATEGORY_TABS,
  DEFAULT_CATEGORY,
  SNAPSHOT_META,
  categoryOgPath,
  getBubbleBoard,
  getCrossCategory,
  getHeadlineNews,
  getSnapshotCategoryFact,
  josa,
} from "@/lib/bubble";
import { measurementWeek } from "@/lib/week";
import { ratioKo } from "@/lib/bubble-format";

const TITLE = "AI 거품 판독기 — 발행 전 10초 팩트 영수증 | GenRank 2027";
const OG_IMAGE = `${BUBBLE_SITE}/og-v11.png`;
const OG_ALT = "AI 거품 판독기 — AI 6곳 추천 무게 vs 한국어 위키 30일 실제 조회수 무게를 다는 실측 저울";
const DESCRIPTION =
  "AI 6곳 추천 순위(GenRank.com)를 한국어 위키백과 최근 30일 실제 조회수와 실측 저울에 달아 거품 경보와 과소평가 보석을 판정하는 발행 전 10초 팩트 영수증. 트로트·K-Pop·K-드라마·한국 영화·산·암호화폐·기업·순문학 8개 업종 112개 항목을 매주 실측한다. 출처: GenRank.com × Wikimedia Pageviews API";

/**
 * v11: 업종별 동적 metadata + 동적 og:image.
 * - 기본 `/`: og-v11.png (1200×630 절대 URL)
 * - `/?c={key}`: 업종별 title·description·canonical·og:image(/api/og?layout=category)를 실측값으로 만든다.
 *   (개별 항목 `/bubble/{업종}/{항목}` 103장도 각자 generateMetadata + /api/og?layout=bubble 로 동적 OG를 가진다.)
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[] }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const raw = Array.isArray(sp.c) ? sp.c[0] : sp.c;
  const key = (raw ?? "").trim();
  const fact = key ? getSnapshotCategoryFact(key) : null;

  if (!fact) {
    return {
      metadataBase: new URL(BUBBLE_SITE),
      title: TITLE,
      description: DESCRIPTION,
      alternates: { canonical: "/" },
      openGraph: {
        title: TITLE,
        description:
          "AI가 1위라던 것, 사람들은 얼마나 찾았을까? AI 6곳 추천을 한국어 위키백과 최근 30일 실제 조회수와 실측 저울에 달아 '거품 경보·보석' 판정 영수증을 뽑습니다.",
        type: "website",
        locale: "ko_KR",
        url: "/",
        siteName: "AI 거품 판독기",
        images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
      },
      twitter: {
        card: "summary_large_image",
        title: TITLE,
        description: "AI 6곳 추천을 한국어 위키 30일 실제 조회수와 실측 저울에 달아 판정하는 발행 전 10초 팩트 영수증.",
        images: [OG_IMAGE],
      },
    };
  }

  const week = measurementWeek(SNAPSHOT_META.weekStart);
  const weekIso = week?.isoLabel ?? "측정 주차";
  const ogUrl = categoryOgPath(fact, weekIso, SNAPSHOT_META.wikiFrom, SNAPSHOT_META.wikiTo);
  const title = `${fact.categoryName} — AI 1위 ${fact.aiTop?.name ?? "–"} vs 사람들 1위 ${fact.viewsTop?.name ?? "–"} (${fact.ratio !== null ? `${ratioKo(fact.ratio)}배` : "–"}) | AI 거품 판독기 ${weekIso}`;
  const description = fact.aiTop && fact.viewsTop
    ? `${fact.categoryName} ${weekIso} 실측 저울: GenRank AI 6곳은 ${josa(fact.aiTop.name, "을", "를")} 1위로 꼽았지만, 한국어 위키백과 30일 실제 조회수는 ${fact.aiTop.views.toLocaleString("ko-KR")}회. 사람들 1위 ${fact.viewsTop.name}(${fact.viewsTop.views.toLocaleString("ko-KR")}회, AI ${fact.viewsTop.aiRank}위·격차 ${fact.viewsTop.gap > 0 ? `+${fact.viewsTop.gap}` : fact.viewsTop.gap < 0 ? `−${Math.abs(fact.viewsTop.gap)}` : "0"}계단)의 ${fact.ratio !== null ? `${ratioKo(fact.ratio)}배` : "–"}. 위키 ${SNAPSHOT_META.wikiFrom} ~ ${SNAPSHOT_META.wikiTo} · 출처 GenRank.com × Wikimedia Pageviews API`
    : `${fact.categoryName} 업종의 AI 거품 판독기 실측 저울 — GenRank AI 6곳 추천 vs 한국어 위키 30일 실제 조회수`;

  return {
    metadataBase: new URL(BUBBLE_SITE),
    title,
    description,
    alternates: { canonical: `/?c=${fact.categoryKey}` },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: `/?c=${fact.categoryKey}`,
      siteName: "AI 거품 판독기",
      images: [{ url: ogUrl, width: 1200, height: 630, alt: `${fact.categoryName} AI 1위 ${fact.aiTop?.name ?? ""} vs 사람들 1위 ${fact.viewsTop?.name ?? ""}` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogUrl],
    },
  };
}

function BoardSkeleton() {
  return (
    <div className="min-h-screen text-stone-900" role="status" aria-live="polite">
      <header className="border-b border-stone-100/15 bg-stone-900 text-stone-100">
        <div className="mx-auto flex h-11 max-w-6xl items-center gap-2.5 px-4 sm:h-12 sm:px-6">
          <span className="flex h-7 w-7 items-center justify-center border border-stone-100/60 font-mono text-[10px] font-black">BD</span>
          <span className="display-serif text-[15px] font-black sm:text-[17px]">AI 거품 판독기</span>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <div className="h-8 w-4/5 max-w-xl animate-pulse bg-stone-900/10" />
        <div className="mt-3 h-4 w-full max-w-2xl animate-pulse bg-stone-900/10" />
        <div className="mt-4 flex gap-1.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-11 w-20 animate-pulse border border-stone-900/10 bg-stone-900/5" />
          ))}
        </div>
        <div className="mt-3 grid gap-2.5 md:grid-cols-2 md:gap-4">
          <div className="h-56 animate-pulse border border-stone-900/10 bg-[#fbf9f3]" />
          <div className="h-56 animate-pulse border border-stone-900/10 bg-[#fbf9f3]" />
        </div>
        <p className="mt-5 font-mono text-[10px] text-stone-500">
          GenRank AI 순위와 Wikimedia 최근 30일 위키 조회수를 실측 저울에 달고 있습니다. 잠시만 기다려 주세요.
        </p>
      </div>
    </div>
  );
}

async function HomeBoard({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[]; e?: string | string[] }>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.c) ? sp.c[0] : sp.c;
  const requested = (raw ?? "").trim();
  if (requested && !CATEGORY_TABS.some((c) => c.key === requested)) {
    return <EmptyBoard requestedKey={requested} />;
  }
  const board = await getBubbleBoard(requested || DEFAULT_CATEGORY);
  if (!board) return <EmptyBoard requestedKey={requested} />;
  const eRaw = Array.isArray(sp.e) ? sp.e[0] : sp.e;
  const initialSlug = (eRaw ?? "").trim() || null;
  return (
    <BubbleBoardView
      board={board}
      activeKey={board.category.key}
      cross={getCrossCategory()}
      news={getHeadlineNews()}
      initialSlug={initialSlug}
    />
  );
}

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[]; e?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <HomeBoard searchParams={searchParams} />
    </Suspense>
  );
}
