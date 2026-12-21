import type { Metadata } from "next";
import DiagnosisApp, { type LatestWeek } from "@/components/DiagnosisApp";
import LandingExamplePreview from "@/components/LandingExamplePreview";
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
    "홈페이지·블로그 글을 발행하기 직전, 업종·초안·내 홈페이지 URL을 GenRank 실제 AI 질문·인용 출처와 대조해 AI 인용 적합도를 채점하고 JSON-LD·구조화 원고 패치를 만들어 주는 스튜디오. 출처: GenRank.com";
  const ogParams = {
    title: "이 초안, AI가 인용할까? — GEO Patch Studio",
    sub: "업종·가게명·초안(선택: 내 홈페이지 URL)을 넣으면 GenRank 실제 AI 질문·인용 출처·인용 도메인과 대조해 채점하고 JSON-LD·구조화 원고 패치를 바로 복사하게 해 줍니다.",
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
      exampleSlot={examplePayload ? <LandingExamplePreview payload={examplePayload} /> : null}
    />
  );
}
