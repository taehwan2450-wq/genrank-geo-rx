import DiagnosisApp, { type LatestWeek } from "@/components/DiagnosisApp";
import { SAMPLE_BUNDLES } from "@/data/samples";
import { measurementWeek } from "@/lib/week";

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

export default function Home() {
  return <DiagnosisApp latestWeek={latestKnownWeek()} />;
}
