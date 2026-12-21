import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { isValidCategoryKey, runDiagnosis } from "@/lib/diagnosis";
import { toErrorResponse } from "@/lib/genrank";
import { inspectSite, normalizeSiteUrl, SiteAuditError } from "@/lib/siteaudit";

export const maxDuration = 30;

/**
 * GET  /api/genrank/audit?url=https://my-site.com&category=services-health-dental&brand=미소플러스치과
 * POST /api/genrank/audit   body: { url, category?, brand? }
 *
 * 실제 URL을 서버에서 크롤해 title·meta description·og:image·viewport·JSON-LD(FAQPage/LocalBusiness)·
 * h1·img alt·본문 분량을 검사한다. category가 있으면 GenRank 활성 질문 커버리지·AI 인용 출처 도메인
 * 포함 여부·최다 인용 유형과의 구조 대조를 결합해 돌려준다.
 */
async function handle(url: string, category: string, brand: string) {
  await connection();
  try {
    if (!url) {
      return Response.json({ ok: false, error: "url 파라미터가 필요합니다.", code: "MISSING_URL" }, { status: 400 });
    }
    try {
      normalizeSiteUrl(url);
    } catch (err) {
      const message = err instanceof SiteAuditError ? err.message : "주소 형식이 올바르지 않습니다.";
      return Response.json({ ok: false, error: message, code: "INVALID_URL" }, { status: 400 });
    }
    const trimmedCategory = category.trim();
    if (trimmedCategory && !isValidCategoryKey(trimmedCategory)) {
      return Response.json({ ok: false, error: "업종 키 형식이 올바르지 않습니다.", code: "INVALID_CATEGORY" }, { status: 400 });
    }
    const diagnosis = trimmedCategory ? await runDiagnosis(trimmedCategory, brand.trim().slice(0, 60) || "내 브랜드") : undefined;
    const siteAudit = await inspectSite(url, diagnosis);
    return Response.json({ ok: true, siteAudit }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  return handle((params.get("url") ?? "").slice(0, 300), (params.get("category") ?? "").slice(0, 100), (params.get("brand") ?? "").slice(0, 60));
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "요청 본문이 올바른 JSON이 아닙니다.", code: "INVALID_JSON" }, { status: 400 });
  }
  const input = (body ?? {}) as { url?: unknown; category?: unknown; brand?: unknown };
  return handle(
    typeof input.url === "string" ? input.url.trim().slice(0, 300) : "",
    typeof input.category === "string" ? input.category.slice(0, 100) : "",
    typeof input.brand === "string" ? input.brand.slice(0, 60) : "",
  );
}
