import { connection } from "next/server";
import { SAMPLE_BUNDLES } from "@/data/samples";
import { getCacheFreshness } from "@/lib/genrank";

/**
 * GET /api/genrank/freshness
 * 서버 캐시 상태와 지금까지 관측한 최신 GenRank 측정 주차(week_start)를 돌려준다.
 * 응답에서 더 새로운 week_start가 관측되면 이전 주차로 저장된 캐시는 다시 조회한다.
 */
export async function GET() {
  await connection();
  const snapshotWeeks = Object.values(SAMPLE_BUNDLES)
    .map((bundle) => bundle.rankings?.week_start ?? "")
    .filter(Boolean)
    .sort();
  return Response.json(
    {
      ok: true,
      ...getCacheFreshness(),
      exampleSnapshotWeekStart: snapshotWeeks[snapshotWeeks.length - 1] ?? null,
      checkedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
