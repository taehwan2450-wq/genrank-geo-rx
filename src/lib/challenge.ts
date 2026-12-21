import { EXAMPLE_PRESETS } from "./examples";
import { buildPlayData } from "./play";
import type { QuizCard } from "./quiz";

/**
 * 「친구에게 이 문제 도전장 보내기」 고정 주소(/play/{업종}/{질문 슬러그}) 데이터 (v9).
 *
 * - 질문 슬러그 하나당 카드가 여러 개(다른 AI 채널의 실제 답변)일 수 있다. 첫 카드가 기본(c=0),
 *   나머지 카드는 ?c=N 으로 고른다. 카드 순서·보기 순서·정답은 실측 데이터 해시로 결정되므로
 *   같은 링크를 누구에게 보내도 같은 문제·같은 결과가 나온다.
 * - 예시 4개 업종은 스냅샷으로 빌드 타임에 정적 생성, 그 외 업종은 요청 시 실시간 API 경로를 탄다.
 */
export interface QuestionChallenge {
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  weekLabel: string;
  slug: string;
  questionText: string;
  questionHref: string;
  /** 같은 질문에 대한 도전장 카드(채널별) — 최소 1개 */
  cards: QuizCard[];
}

export async function buildQuestionChallenge(categoryKey: string, slug: string): Promise<QuestionChallenge | null> {
  if (!categoryKey || !slug) return null;
  let data;
  try {
    data = await buildPlayData(categoryKey);
  } catch {
    return null;
  }
  const cards = data.quiz.filter((card) => card.questionSlug === slug);
  if (cards.length === 0) return null;
  return {
    categoryKey,
    categoryName: data.categoryName,
    weekStart: data.weekStart,
    weekLabel: data.weekLabel,
    slug,
    questionText: cards[0].questionText,
    questionHref: cards[0].questionHref,
    cards,
  };
}

/** 정적 생성할 도전장 페이지 목록(예시 4개 업종의 모든 질문 슬러그). */
export async function listChallengeParams(): Promise<{ key: string; slug: string }[]> {
  const out: { key: string; slug: string }[] = [];
  for (const preset of EXAMPLE_PRESETS) {
    try {
      const data = await buildPlayData(preset.key);
      const seen = new Set<string>();
      for (const card of data.quiz) {
        if (seen.has(card.questionSlug)) continue;
        seen.add(card.questionSlug);
        out.push({ key: preset.key, slug: card.questionSlug });
      }
    } catch {
      // 한 업종이 실패해도 나머지 업종의 도전장은 그대로 만든다.
    }
  }
  return out;
}
