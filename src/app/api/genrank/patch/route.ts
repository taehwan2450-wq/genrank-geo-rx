import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { isValidCategoryKey, runDiagnosis } from "@/lib/diagnosis";
import { fillDiagnosisExample } from "@/lib/exampleData";
import { findExamplePreset } from "@/lib/examples";
import { toErrorResponse } from "@/lib/genrank";
import { MIN_DRAFT_CHARS, buildPatchStudio, clampDraft } from "@/lib/patch";
import { inspectSite } from "@/lib/siteaudit";

export const maxDuration = 30;

/**
 * POST /api/genrank/patch
 * body: { category: string, brand: string, draft: string, url?: string }
 *
 * 업종·브랜드·발행 직전 초안(+ 선택: 내 홈페이지 URL)을 받아
 * 1) GenRank API v2(실측 스냅샷 또는 실시간)의 실제 질문·인용 출처로 초안을 채점하고
 * 2) 홈페이지 <head>용 JSON-LD + 네이버 블로그·티스토리용 Before→After 원고 패치 +
 * 3) 패치 전/후 AI 인용 커버리지 시뮬레이션을 돌려준다.
 * 4) url이 있으면 실제 페이지를 서버에서 크롤링해 메타·JSON-LD·FAQ 구조를 GenRank 질문·인용 도메인과 대조한 siteAudit을 함께 반환한다.
 */
export async function POST(request: NextRequest) {
  await connection();
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ ok: false, error: "요청 본문이 올바른 JSON이 아닙니다.", code: "INVALID_JSON" }, { status: 400 });
    }
    const input = (body ?? {}) as { category?: unknown; brand?: unknown; draft?: unknown; url?: unknown };
    const category = typeof input.category === "string" ? input.category.trim() : "";
    const brand = typeof input.brand === "string" ? input.brand.trim().replace(/\s+/g, " ").slice(0, 60) : "";
    const draftRaw = typeof input.draft === "string" ? input.draft : "";
    const urlRaw = typeof input.url === "string" ? input.url.trim().slice(0, 300) : "";

    if (!category) {
      return Response.json({ ok: false, error: "업종(category)을 먼저 선택해 주세요.", code: "MISSING_CATEGORY" }, { status: 400 });
    }
    if (!isValidCategoryKey(category)) {
      return Response.json({ ok: false, error: "업종 키 형식이 올바르지 않습니다.", code: "INVALID_CATEGORY" }, { status: 400 });
    }
    if (!brand) {
      return Response.json(
        { ok: false, error: "가게·서비스명(brand)을 입력해 주세요. JSON-LD와 원고 패치에 사용됩니다.", code: "MISSING_BRAND" },
        { status: 400 },
      );
    }
    const draft = clampDraft(draftRaw);
    if (draft.length < MIN_DRAFT_CHARS) {
      return Response.json(
        { ok: false, error: `초안을 ${MIN_DRAFT_CHARS}자 이상 붙여넣어 주세요. (현재 ${draft.length}자)`, code: "DRAFT_TOO_SHORT" },
        { status: 400 },
      );
    }

    const diagnosisRaw = await runDiagnosis(category, brand);
    // 원클릭 예시 브랜드 + 예시 초안을 그대로 채점한 경우에만 예시 값을 채워 보여 준다.
    // (사용자가 직접 쓴 브랜드·초안에는 [대괄호] 자리표시자 안내가 그대로 남는다.)
    const preset = findExamplePreset(category);
    const isExampleDraft = Boolean(preset && diagnosisRaw.brand.name === preset.brand && clampDraft(preset.draft) === draft);
    const diagnosis = isExampleDraft && preset ? fillDiagnosisExample(diagnosisRaw, preset.facts) : diagnosisRaw;
    const patch = buildPatchStudio(diagnosis, draft, isExampleDraft && preset ? preset.facts : undefined);

    // 선택: 내 홈페이지 URL 실제 크롤 검사 × GenRank 데이터 교차
    const siteAudit = urlRaw ? await inspectSite(urlRaw, diagnosis) : null;

    return Response.json({ ok: true, diagnosis, patch, siteAudit, ...(isExampleDraft && preset ? { exampleFacts: preset.facts } : {}) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return toErrorResponse(error);
  }
}
