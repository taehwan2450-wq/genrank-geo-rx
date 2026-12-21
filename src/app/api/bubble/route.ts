import type { NextRequest } from "next/server";
import { CATEGORY_KEYS, getBubbleBoard, getCrossCategory } from "@/lib/bubble";

/**
 * GET /api/bubble?category={key}
 * - 200: 판독 보드 JSON (실시간 GenRank 순위 + Wikimedia 30일 조회수, 실패 시 스냅샷 폴백)
 * - 404: { ok:false, error, code:"UNKNOWN_CATEGORY" } — 없는 업종
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const category = sp.get("category");

  if (sp.get("summary") === "1") {
    return Response.json(
      { ok: true, ...getCrossCategory(), categories: CATEGORY_KEYS },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } },
    );
  }

  if (!category || !CATEGORY_KEYS.includes(category)) {
    return Response.json(
      {
        ok: false,
        error: "이번 주 판독표에 없는 업종입니다. 지원 업종: " + CATEGORY_KEYS.join(", "),
        code: "UNKNOWN_CATEGORY",
        categories: CATEGORY_KEYS,
      },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const board = await getBubbleBoard(category);
    if (!board) {
      return Response.json({ ok: false, error: "판독 보드를 계산하지 못했습니다.", code: "EMPTY" }, { status: 404 });
    }
    return Response.json(
      { ok: true, board },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
    );
  } catch {
    return Response.json(
      { ok: false, error: "API 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.", code: "UPSTREAM_ERROR" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
