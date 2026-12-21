import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { listCategories } from "@/lib/diagnosis";
import { toErrorResponse } from "@/lib/genrank";

/**
 * GET /api/genrank/categories?q=치과
 * GenRank `/categories?language=ko` 목록을 서버에서 캐시하고, 업종명·키·영문명으로 검색한다.
 * 이름으로 찾지 못한 질의는 GenRank의 q 검색(질문 텍스트 매칭)에 1회 위임한다.
 */
export async function GET(request: NextRequest) {
  await connection();
  try {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    const body = await listCategories(q);
    return Response.json(body, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
