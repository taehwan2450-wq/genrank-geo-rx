import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { isValidCategoryKey, runDiagnosis } from "@/lib/diagnosis";
import { toErrorResponse } from "@/lib/genrank";

export const maxDuration = 30;

/**
 * GET /api/genrank/diagnose?category=services-health-dental&brand=미소플러스치과
 * 서버에서 GenRank API v2의 rankings · matrix(+pin) · citations · graph 를 병렬 호출해
 * 6개 AI 사각지대 진단 · 인용 출처 X-Ray · 1위 탈환 처방전을 하나의 JSON으로 돌려준다.
 */
export async function GET(request: NextRequest) {
  await connection();
  try {
    const category = (request.nextUrl.searchParams.get("category") ?? "").trim();
    const brand = (request.nextUrl.searchParams.get("brand") ?? "").trim();

    if (!category) {
      return Response.json({ ok: false, error: "업종(category)을 먼저 선택해 주세요.", code: "MISSING_CATEGORY" }, { status: 400 });
    }
    if (!isValidCategoryKey(category)) {
      return Response.json({ ok: false, error: "업종 키 형식이 올바르지 않습니다.", code: "INVALID_CATEGORY" }, { status: 400 });
    }
    if (!brand) {
      return Response.json({ ok: false, error: "브랜드명(brand)을 입력해 주세요. 아직 순위에 없는 브랜드도 진단할 수 있습니다.", code: "MISSING_BRAND" }, { status: 400 });
    }
    if (brand.length > 60) {
      return Response.json({ ok: false, error: "브랜드명은 60자 이하로 입력해 주세요.", code: "BRAND_TOO_LONG" }, { status: 400 });
    }

    const result = await runDiagnosis(category, brand);
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
