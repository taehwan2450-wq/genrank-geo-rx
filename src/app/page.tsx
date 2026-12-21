import DiagnosisApp, { type LatestWeek } from "@/components/DiagnosisApp";
import LandingExamplePreview from "@/components/LandingExamplePreview";
import { SAMPLE_BUNDLES } from "@/data/samples";
import { buildExamplePayload } from "@/lib/exampleData";
import { measurementWeek } from "@/lib/week";
import { summarizeWeeklyChange } from "@/lib/weekly";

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
