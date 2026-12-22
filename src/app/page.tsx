import type { Metadata } from "next";
import { Suspense } from "react";
import { BubbleBoardView, EmptyBoard } from "@/components/bubble/BubbleBoardView";
import { BUBBLE_SITE, CATEGORY_TABS, DEFAULT_CATEGORY, getBubbleBoard, getCrossCategory } from "@/lib/bubble";

const TITLE = "AI 거품 판독기 — 사람들(위키백과) vs AI 6곳 | GenRank 2027";
const OG_IMAGE = `${BUBBLE_SITE}/og-v10.png`;
const OG_ALT = "AI 거품 판독기 — 사람들(한국어 위키 30일 실제 조회수) vs AI 6곳";

export const metadata: Metadata = {
  metadataBase: new URL(BUBBLE_SITE),
  title: TITLE,
  description:
    "GenRank AI 6곳 추천 순위와 한국어 위키백과 최근 30일 실제 조회수를 정면 대조해 AI만 미는 거품과 AI가 놓친 진짜 인기(보석)를 찾는 판독기. 트로트·K-Pop·K-드라마·한국 영화·산·암호화폐·기업·순문학 8개 업종. 출처: GenRank.com × Wikimedia Pageviews API",
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description:
      "AI가 1위라던 것, 사람들은 얼마나 찾았을까? 한국어 위키백과 최근 30일 실제 조회수와 GenRank AI 6곳 추천 순위를 정면 대조한 영수증.",
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "AI 거품 판독기",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "한국어 위키 30일 실제 조회수 vs GenRank AI 6곳 추천 순위 — AI 거품과 놓친 보석을 찾는 판독기.",
    images: [OG_IMAGE],
  },
};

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
          GenRank AI 순위와 Wikimedia 최근 30일 위키 조회수를 대조하고 있습니다. 잠시만 기다려 주세요.
        </p>
      </div>
    </div>
  );
}

async function HomeBoard({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.c) ? sp.c[0] : sp.c;
  const requested = (raw ?? "").trim();
  if (requested && !CATEGORY_TABS.some((c) => c.key === requested)) {
    return <EmptyBoard requestedKey={requested} />;
  }
  const board = await getBubbleBoard(requested || DEFAULT_CATEGORY);
  if (!board) return <EmptyBoard requestedKey={requested} />;
  return <BubbleBoardView board={board} activeKey={board.category.key} cross={getCrossCategory()} />;
}

export default function Home({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <HomeBoard searchParams={searchParams} />
    </Suspense>
  );
}

