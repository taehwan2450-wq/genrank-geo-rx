import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { toErrorResponse } from "@/lib/genrank";
import { PLAY_CATEGORIES, buildPlayData } from "@/lib/play";

/**
 * GET /api/genrank/play?category=services-health-dental
 * 첫 화면 놀이터 데이터 — 2026-52주 실측 블라인드 퀴즈 카드 + 실측 역설 3종.
 * 예시 4개 업종은 GenRank API v2 스냅샷으로 즉시, 그 외 업종은 실시간 API(+10분 캐시)로 만든다.
 */
export async function GET(request: NextRequest) {
  await connection();
  try {
    const category = request.nextUrl.searchParams.get("category") ?? PLAY_CATEGORIES[0].key;
    const data = await buildPlayData(category);
    return Response.json(
      { ok: true, ...data, categories: PLAY_CATEGORIES },
      { headers: { "Cache-Control": data.source === "snapshot" ? "public, s-maxage=300, stale-while-revalidate=600" : "no-store" } },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
