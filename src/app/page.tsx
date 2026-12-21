import type { Metadata } from "next";
import DiagnosisApp, { type LatestWeek } from "@/components/DiagnosisApp";
import LandingExamplePreview from "@/components/LandingExamplePreview";
import FindingsStrip from "@/components/FindingsStrip";
import { SAMPLE_BUNDLES } from "@/data/samples";
import { buildExamplePayload } from "@/lib/exampleData";
import { ogImageMeta } from "@/lib/og";
import { measurementWeek } from "@/lib/week";
import { summarizeWeeklyChange } from "@/lib/weekly";

export async function generateMetadata(): Promise<Metadata> {
  const examplePayload = await buildExamplePayload("services-health-dental");
  const week = measurementWeek(examplePayload?.diagnosis.meta.weekStart ?? "2026-12-20");
  const scoreLine = examplePayload ? `${examplePayload.patch.score.total}점 → 패치 후 ${examplePayload.patch.simulation.after.total}점` : "초안 채점 → 패치";
  const title = "GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오 | GenRank";
  const description =
    "매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 월요일 아침 3분 만에 진단하고 JSON-LD·원고 패치를 바로 적용하는 소상공인·에디터용 스튜디오. GenRank 실제 AI 질문·인용 출처와 대조해 채점합니다. 출처: GenRank.com";
  const ogParams = {
    title: "월요일 아침 3분, AI 추천에서 빠진 이유를 진단",
    sub: "매주 일요일 GenRank 측정 직후 소상공인·에디터가 여는 곳. 업종·초안(선택: 내 홈페이지 URL)을 넣으면 GenRank 실제 AI 질문·인용 출처와 대조해 채점하고 JSON-LD·구조화 원고 패치를 바로 복사하게 해 줍니다.",
    badge: `치과 예시 ${scoreLine}`,
    kicker: "발행 직전 3분 · GEO Patch Studio",
    foot: `데이터 출처: GenRank.com · 측정 주차 ${week?.short ?? "–"}`,
  };
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: { title: "GEO Patch Studio — 이 초안, AI가 인용할까?", description, type: "website", locale: "ko_KR", url: "/", images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title: "GEO Patch Studio — 이 초안, AI가 인용할까?", description, images: ogImageMeta(ogParams).map((img) => img.url) },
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
  // 첫 화면(서버 렌더 HTML)에 실제 채점·패치 결과가 바로 보이도록 예시 하나를 계산한다.
  const examplePayload = await buildExamplePayload("services-health-dental");
  return (
    <DiagnosisApp
      latestWeek={latestKnownWeek()}
      weeklySummary={examplePayload ? summarizeWeeklyChange(examplePayload.diagnosis) : null}
      heroFindings={examplePayload ? <FindingsStrip diagnosis={examplePayload.diagnosis} /> : null}
      exampleSlot={examplePayload ? <LandingExamplePreview payload={examplePayload} /> : null}
    />
  );
}
