import { SAMPLE_BUNDLES } from "@/data/samples";
import { buildAnomalies, type Anomaly } from "./anomalies";
import { runDiagnosis, isValidCategoryKey } from "./diagnosis";
import { EXAMPLE_PRESETS, findExamplePreset } from "./examples";
import { TTL, genrankGet, GenRankError } from "./genrank";
import { buildQuizCards, digestFromQuestionResults, type QuizCard } from "./quiz";
import type { ApiRankingsResponse, QuestionDigest, QuestionResultsResponse } from "./types";
import { measurementWeek, nextMeasurementWeek } from "./week";

/**
 * 첫 화면 놀이터(블라인드 퀴즈 + 실측 역설 탐지기) 데이터를 만든다.
 * - 예시 4개 업종: 저장된 GenRank API v2 스냅샷(2026-52주)으로 즉시 계산 (API 호출 0).
 * - 그 외 업종: 실시간 API로 순위·질문 결과를 불러와 같은 계산을 수행하고 10분 캐시.
 */

export interface PlayCategory {
  key: string;
  label: string;
}

export interface PlayData {
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  weekLabel: string;
  source: "snapshot" | "live";
  quiz: QuizCard[];
  /** 서버가 가진 전체 카드 수 (첫 SSR에는 HTML 예산 때문에 일부만 싣고 하이드레이션 뒤 채운다) */
  totalQuizCards?: number;
  anomalies: Anomaly[];
  /** 다음 측정 주차 — 재측정 알림(.ics)과 새 주차 안내에 쓴다 */
  nextWeek?: { weekStart: string; isoLabel: string; basisDate: string } | null;
  note?: string;
}

export const PLAY_CATEGORIES: PlayCategory[] = EXAMPLE_PRESETS.map((preset) => ({ key: preset.key, label: preset.label }));

const liveCache = new Map<string, { expires: number; data: PlayData }>();

function nextWeekOf(weekStart: string | null | undefined): PlayData["nextWeek"] {
  const next = nextMeasurementWeek(weekStart);
  return next ? { weekStart: next.weekStart, isoLabel: next.isoLabel, basisDate: next.basisDate } : null;
}

export async function buildPlayData(categoryKey: string): Promise<PlayData> {
  const preset = findExamplePreset(categoryKey);
  const sample = SAMPLE_BUNDLES[categoryKey];
  if (preset && sample) {
    const diagnosis = await runDiagnosis(categoryKey, preset.brand);
    const week = measurementWeek(diagnosis.meta.weekStart);
    const quiz = buildQuizCards({
      categoryKey,
      categoryName: diagnosis.category.name,
      brand: preset.brand,
      weekStart: diagnosis.meta.weekStart,
      digests: diagnosis.questionDigests ?? [],
      maxCards: 8,
    });
    const anomalies = buildAnomalies(diagnosis);
    return {
      categoryKey,
      categoryName: diagnosis.category.name,
      weekStart: diagnosis.meta.weekStart,
      weekLabel: week?.isoLabel ?? diagnosis.meta.weekStart,
      source: "snapshot",
      quiz,
      anomalies,
      nextWeek: nextWeekOf(diagnosis.meta.weekStart),
    };
  }
  return buildLivePlayData(categoryKey);
}

async function buildLivePlayData(categoryKey: string): Promise<PlayData> {
  if (!isValidCategoryKey(categoryKey)) {
    throw new GenRankError(400, "INVALID_CATEGORY", "업종 키가 올바르지 않습니다.");
  }
  const cached = liveCache.get(categoryKey);
  if (cached && cached.expires > Date.now()) return cached.data;

  const rankings = await genrankGet<ApiRankingsResponse>(
    `/categories/${encodeURIComponent(categoryKey)}/rankings`,
    { limit: 3 },
    { ttlMs: TTL.categoryData },
  );
  const top = rankings.rankings?.[0];
  if (!top) {
    throw new GenRankError(404, "NO_RANKINGS", "이 업종에는 아직 GenRank 순위 데이터가 없습니다.");
  }
  const diagnosis = await runDiagnosis(categoryKey, top.name);
  const anomalies = buildAnomalies(diagnosis);

  const digests: QuestionDigest[] = [];
  const activeQuestions = (diagnosis.questions ?? []).slice(0, 2);
  for (const question of activeQuestions) {
    try {
      const results = await genrankGet<QuestionResultsResponse>(
        `/questions/${encodeURIComponent(question.slug)}/results`,
        {},
        { ttlMs: TTL.categoryData },
      );
      const digest = digestFromQuestionResults(results);
      if (digest.responses.length > 0) digests.push(digest);
    } catch {
      // 질문 하나가 실패해도 나머지로 계속 만든다.
    }
  }
  const quiz = buildQuizCards({
    categoryKey,
    categoryName: diagnosis.category.name,
    brand: top.name,
    weekStart: diagnosis.meta.weekStart,
    digests,
    maxCards: 6,
  });
  const week = measurementWeek(diagnosis.meta.weekStart);
  const data: PlayData = {
    categoryKey,
    categoryName: diagnosis.category.name,
    weekStart: diagnosis.meta.weekStart,
    weekLabel: week?.isoLabel ?? diagnosis.meta.weekStart,
    source: "live",
    quiz,
    anomalies,
    nextWeek: nextWeekOf(diagnosis.meta.weekStart),
    ...(quiz.length === 0 ? { note: "이 업종은 질문별 AI 답변 발췌가 아직 없어 퀴즈 카드가 비어 있습니다. 아래 '내 원고로 실험하기'에서 초안을 채점해 볼 수 있습니다." } : {}),
  };
  liveCache.set(categoryKey, { expires: Date.now() + TTL.categoryData, data });
  return data;
}
