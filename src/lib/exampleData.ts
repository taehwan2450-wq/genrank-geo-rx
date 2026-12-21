import { SAMPLE_BUNDLES } from "@/data/samples";
import { EXAMPLE_PRESETS, findExamplePreset } from "./examples";
import { runDiagnosis } from "./diagnosis";
import { buildPatchStudio } from "./patch";
import type { PatchApiResponse } from "./types";

/**
 * 예시 4개 업종(스냅샷 보유)은 정적 빌드 시점에 실제 채점·패치 엔진을 돌려
 * 홈·/c·/b·/q 페이지의 첫 HTML에 실제 결과가 들어가게 한다. (API 키 호출 없음)
 */
export async function buildExamplePayload(categoryKey: string, brandOverride?: string): Promise<PatchApiResponse | null> {
  const preset = findExamplePreset(categoryKey);
  if (!preset) return null;
  const brand = brandOverride?.trim() || preset.brand;
  if (brand !== preset.brand) return null;
  const diagnosis = await runDiagnosis(categoryKey, brand);
  const patch = buildPatchStudio(diagnosis, preset.draft);
  return { ok: true, diagnosis, patch };
}

export const EXAMPLE_CATEGORY_KEYS = EXAMPLE_PRESETS.map((preset) => preset.key);

export interface ExampleQuestionEntry {
  key: string;
  slug: string;
  text: string;
  intentLabel: string;
  categoryName: string;
  brand: string;
  covered: boolean;
  keywords: string[];
  missing: string[];
}

export async function listExampleQuestions(): Promise<ExampleQuestionEntry[]> {
  const out: ExampleQuestionEntry[] = [];
  for (const preset of EXAMPLE_PRESETS) {
    const bundle = SAMPLE_BUNDLES[preset.key];
    if (!bundle?.questions?.questions) continue;
    const payload = await buildExamplePayload(preset.key);
    if (!payload) continue;
    for (const item of payload.patch.questionCoverage.items) {
      if (item.synthetic) continue;
      out.push({
        key: preset.key,
        slug: item.slug,
        text: item.text,
        intentLabel: item.intentLabel,
        categoryName: payload.diagnosis.category.name,
        brand: payload.diagnosis.brand.name,
        covered: item.covered,
        keywords: item.keywords,
        missing: item.missing,
      });
    }
  }
  return out;
}

/** JSON-LD 코드에서 FAQPage의 Question/Answer 목록을 꺼낸다. */
export function faqFromJsonLd(json: string): { question: string; answer: string }[] {
  try {
    const parsed = JSON.parse(json) as { "@graph"?: { "@type"?: string; mainEntity?: { name?: string; acceptedAnswer?: { text?: string } }[] }[] };
    const faqNode = (parsed["@graph"] ?? []).find((node) => node["@type"] === "FAQPage");
    return (faqNode?.mainEntity ?? []).map((entry) => ({
      question: entry.name ?? "",
      answer: entry.acceptedAnswer?.text ?? "",
    }));
  } catch {
    return [];
  }
}
