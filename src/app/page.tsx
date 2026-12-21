import type { Metadata } from "next";
import DiagnosisApp, { type LatestWeek } from "@/components/DiagnosisApp";
import LandingExamplePreview from "@/components/LandingExamplePreview";
import { SAMPLE_BUNDLES } from "@/data/samples";
import { buildExamplePayload } from "@/lib/exampleData";
import { ogImageMeta } from "@/lib/og";
import { PLAY_CATEGORIES, buildPlayData } from "@/lib/play";
import { measurementWeek } from "@/lib/week";
import { summarizeWeeklyChange } from "@/lib/weekly";

export async function generateMetadata(): Promise<Metadata> {
  const examplePayload = await buildExamplePayload("services-health-dental");
  const week = measurementWeek(examplePayload?.diagnosis.meta.weekStart ?? "2026-12-20");
  const scoreLine = examplePayload ? `${examplePayload.patch.score.total}점 → 패치 후 ${examplePayload.patch.simulation.after.total}점` : "초안 채점 → 패치";
  const title = "GEO Patch Studio — AI 인용 블라인드 퀴즈 & 2026-52주 실측 역설 탐지기 | GenRank";
  const description =
    "2026-52주 GenRank 실측 데이터로 AI가 실제로 인용한 문장을 맞히는 블라인드 퀴즈와 무주공산·외부 인용 편중·채널 불일치 역설 탐지기. 문장을 켜고 끄며 인용 자리를 바꾸는 1문장 쟁탈전과 JSON-LD·원고 패치. 출처: GenRank.com";
  const ogParams = {
    title: "AI가 실제로 인용한 문장, 맞혀 보세요",
    sub: "2026-52주 GenRank 실측 AI 답변 발췌로 바로 푸는 블라인드 퀴즈. 업종을 바꾸면 무주공산·공식 사이트 실종·채널 불일치 역설 3종이 열립니다.",
    badge: `치과 예시 ${scoreLine}`,
    kicker: "2026-52주 실측 · GEO Patch Studio",
    foot: `데이터 출처: GenRank.com · 측정 주차 ${week?.short ?? "–"}`,
  };
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: { title: "AI가 실제로 인용한 문장, 맞혀 보세요 — GEO Patch Studio", description, type: "website", locale: "ko_KR", url: "/", images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title: "AI가 실제로 인용한 문장, 맞혀 보세요", description, images: ogImageMeta(ogParams).map((img) => img.url) },
  };
}

/** 예시 스냅샷에 기록된 최신 GenRank 측정 주차(week_start)를 화면 상단 표기에 사용한다. */
function latestKnownWeek(): LatestWeek | null {
  const weekStarts = Object.values(SAMPLE_BUNDLES)
    .map((bundle) => bundle.rankings?.week_start ?? bundle.matrix?.meta?.week_start ?? "")
    .filter(Boolean)
    .sort();
  const latest = weekStarts[weekStarts.length - 1];
  const week = measurementWeek(latest);
  if (!week) return null;
  return {
    weekStart: week.weekStart,
    isoLabel: week.isoLabel,
    basisDate: week.basisDate,
    rangeLabel: week.rangeLabel,
    short: week.short,
    full: week.full,
  };
}

export default async function Home() {
  // 첫 화면(서버 렌더 HTML)에 실제 블라인드 퀴즈 카드와 실측 역설 3종이 바로 보이도록 치과 예시를 계산한다.
  const examplePayload = await buildExamplePayload("services-health-dental");
  const play = await buildPlayData("services-health-dental");
  // 첫 HTML(RSC payload)을 400KB 아래로 유지하려고 초기 렌더에는 퀴즈 카드 1개만 싣는다.
  // 하이드레이션 직후 PlayGround가 /api/genrank/play 로 전체 카드(8개)를 채우고, 업종 탭 전환도 같은 API를 쓴다.
  const initialPlay = {
    ...play,
    // HTML 예산: 첫 카드의 발췌는 240자만 싣고, 하이드레이션 뒤 전체 카드(320자 발췌 8개)로 교체된다.
    quiz: play.quiz.slice(0, 1).map((card) => ({ ...card, excerpt: card.excerpt.slice(0, 240) })),
    totalQuizCards: play.quiz.length,
  };
  return (
    <DiagnosisApp
      latestWeek={latestKnownWeek()}
      weeklySummary={examplePayload ? summarizeWeeklyChange(examplePayload.diagnosis) : null}
      exampleSlot={examplePayload ? <LandingExamplePreview payload={examplePayload} /> : null}
      initialPlay={initialPlay}
      playCategories={PLAY_CATEGORIES}
    />
  );
}
