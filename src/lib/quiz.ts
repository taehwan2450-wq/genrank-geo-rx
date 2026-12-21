import { channelMeta, citationTypeLabel } from "./labels";
import { genrankQuestionUrl, genrankWeekUrl } from "./links";
import { josa } from "./lab";
import type { QuestionDigest, QuestionResultsResponse } from "./types";
import { measurementWeek } from "./week";

/**
 * 「AI가 실제로 인용한 문장 맞히기」 블라인드 퀴즈 (v8).
 *
 * 정답 보기 1개는 GenRank API v2 `GET /questions/{slug}/results` 의 실제 2026-52주 AI 답변
 * 발췌에서 뽑은 문장입니다(해당 답변이 실제로 인용한 출처 도메인·채널과 함께 공개).
 * 오답 보기는 다음 두 종류를 섞습니다.
 *  - promo  : 미인용 일반 홍보 문장 (데이터의 업종·브랜드명으로 조립한 홍보 문구, 실제 AI 답변 아님)
 *  - other  : 같은 업종의 다른 질문에 대한 실제 AI 답변 발췌 (질문이 다르므로 이 질문의 답이 아님)
 *
 * 모든 카드의 정답은 서버에서 스냅샷/API 실측 데이터로만 생성하며, 하드코딩 문장이 없습니다.
 */

export type QuizOptionKind = "answer" | "promo" | "other";

export interface QuizOption {
  text: string;
  kind: QuizOptionKind;
  /** 오답 해설 (정답 보기에는 빈 문자열) */
  note: string;
}

export interface QuizCard {
  id: string;
  categoryKey: string;
  categoryName: string;
  questionSlug: string;
  questionText: string;
  questionHref: string;
  weekStart: string;
  weekLabel: string;
  weekHref: string | null;
  channelId: string;
  channelName: string;
  channelShort: string;
  domain: string;
  domainType: string;
  domainTypeLabel: string;
  citationTitle: string | null;
  citationUrl: string | null;
  /** 정답 문장이 실제로 답변에서 언급한 1순위 장소·브랜드 (지도 검색 링크용 — 실측 응답의 entities[0]) */
  leadEntity: string | null;
  /** 근거 원문 발췌 (실제 AI 답변) */
  excerpt: string;
  options: QuizOption[];
  correctIndex: number;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normalizeBrand(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[\s·._\-/,&+]/g, "");
}

/** 마크다운 잔재·강조 표시·각주 번호를 걷어낸다. */
export function cleanAnswerText(raw: string): string {
  return String(raw ?? "")
    .replace(/\[강조 표시 시작\]/g, "")
    .replace(/\[강조 표시 끝\]/g, "")
    .replace(/\[\d+(?:,\s*\d+)*\]/g, " ")
    .replace(/\*\*/g, "")
    .replace(/\s*--\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const QUESTION_STOPWORDS = new Set([
  "추천",
  "해줘",
  "해줘요",
  "어디야",
  "어디",
  "뭐야",
  "뭐",
  "있어",
  "있나요",
  "중에",
  "가장",
  "좋은",
  "잘하는",
  "유명한",
  "알려줘",
  "해야",
  "할까",
  "어떤",
  "어떻게",
  "많이",
  "좀",
  "좋아",
  "쓰기",
  "편한",
]);

function questionTokens(questionText: string): string[] {
  return (questionText.match(/[가-힣A-Za-z0-9]{2,}/g) ?? [])
    .map((token) => token.toLowerCase())
    .filter((token) => !QUESTION_STOPWORDS.has(token))
    .slice(0, 6);
}

/** 실제 AI 답변 발췌에서 퀴즈 보기로 쓸 만한 한 문장을 고른다. */
export function extractQuizSentence(raw: string, questionText = ""): string | null {
  const clean = cleanAnswerText(raw);
  if (clean.length < 24) return null;
  const tokens = questionTokens(questionText);
  const chunks = clean
    .split(/(?<=[.!?])\s+|(?<=[.!?])(?=[가-힣A-Za-z])/)
    .map((s) => s.replace(/^[\s\-–—•·]+/, "").trim())
    .filter(Boolean);

  const candidates = chunks.filter((s) => {
    if (s.length < 28 || s.length > 124) return false;
    if (/^\d+[.)]\s?/.test(s)) return false;
    if (/^[A-Za-z]+\.\s/.test(s)) return false;
    if (s.includes("|") || s.includes("http") || s.includes("www.") || /[:：]/.test(s)) return false;
    if ((s.match(/[가-힣]/g) ?? []).length < 8) return false;
    if (/^(검색된|아래|다음|위)\s/.test(s) && s.length < 45) return false;
    return true;
  });

  if (candidates.length > 0) {
    const scored = candidates.map((s, index) => {
      let score = 0;
      if (/[.!?]$/.test(s)) score += 12;
      if (s.length >= 42 && s.length <= 100) score += 6;
      if (/(추천|기준|중요|확인|필요|있습니다|합니다|해요|예요|입니다)/.test(s)) score += 3;
      if (/[‘’"'“”]/.test(s)) score += 1;
      const lower = s.toLowerCase();
      for (const token of tokens) {
        if (lower.includes(token)) score += 4;
      }
      if (/\d/.test(s)) score += 1;
      return { s, score, index };
    });
    scored.sort((a, b) => b.score - a.score || a.index - b.index);
    return scored[0].s;
  }

  // 문장 경계가 없으면 발췌 앞부분을 단어 경계에서 자른다.
  if (clean.length < 30) return null;
  const cut = clean.slice(0, 104);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = lastSpace > 60 ? cut.slice(0, lastSpace) : cut;
  return `${trimmed.replace(/[,·\-\s]+$/, "")}…`;
}

function promoLines(brand: string, categoryName: string, index: number): string {
  const brandTopic = josa(brand, "은는");
  const lines = [
    `${brandTopic} ${categoryName} 분야에서 오랜 경력과 친절한 상담으로 많은 고객이 찾는 믿을 수 있는 곳입니다.`,
    `${brandTopic} 최신 시설과 전문 인력을 갖춰 ${categoryName} 이용 전에 꼭 확인해야 할 조건을 모두 갖췄습니다.`,
    `${brandTopic} ${categoryName}에서 합리적인 가격과 최고급 서비스를 동시에 누릴 수 있는 추천 브랜드입니다.`,
    `${brandTopic} 고객 만족을 최우선으로 하는 ${categoryName} 브랜드로, 처음 찾는 분도 편하게 이용할 수 있습니다.`,
  ];
  return lines[index % lines.length];
}

function pickPromo(brand: string, categoryName: string, seed: string): string {
  return promoLines(brand, categoryName, hashString(seed) % 4);
}

function containsBrand(entityNames: string[], brand: string): boolean {
  const target = normalizeBrand(brand);
  if (!target) return false;
  return entityNames.some((name) => {
    const n = normalizeBrand(name);
    return n === target || n.includes(target) || target.includes(n);
  });
}

/** GenRank `/questions/{slug}/results` 응답을 화면용 요약(QuestionDigest)으로 바꾼다. */
export function digestFromQuestionResults(results: QuestionResultsResponse): QuestionDigest {
  const modelName = new Map((results.models ?? []).map((m) => [m.model_id, m.name]));
  return {
    slug: results.question?.slug ?? "",
    text: results.question?.text ?? "",
    weekStart: results.week_start ?? results.meta?.week_start ?? null,
    capturedAt: new Date().toISOString(),
    responses: (results.responses ?? []).map((r) => {
      const seen = new Set<string>();
      const citations: QuestionDigest["responses"][number]["citations"] = [];
      for (const c of r.citations ?? []) {
        if (!c?.domain || seen.has(c.domain)) continue;
        seen.add(c.domain);
        citations.push({ domain: c.domain, title: c.title ?? null, url: c.url ?? null, type: c.type ?? null });
        if (citations.length >= 4) break;
      }
      return {
        model_id: r.model_id,
        modelName: modelName.get(r.model_id) ?? r.model_id,
        status: r.status ?? "ok",
        entityNames: (r.entities ?? []).slice(0, 8).map((e) => e.name).filter(Boolean),
        entityCount: (r.entities ?? []).length,
        citations,
        citationCount: (r.citations ?? []).length,
        excerpt: cleanAnswerText(r.response_text ?? "").slice(0, 320),
      };
    }),
  };
}

export interface QuizBuildOptions {
  categoryKey: string;
  categoryName: string;
  brand: string;
  weekStart: string | null;
  digests: QuestionDigest[];
  maxCards?: number;
}

interface SourceSentence {
  digest: QuestionDigest;
  responseIndex: number;
  model_id: string;
  modelName: string;
  sentence: string;
  leadEntity: string | null;
}

/**
 * 질문 요약(QuestionDigest[])에서 3지선다 블라인드 퀴즈 카드를 만든다.
 * 정답은 실제 AI 답변 발췌에서만 뽑고, 오답은 다른 질문의 실제 발췌 1개 + 미인용 홍보 문장 1개를 섞는다.
 */
export function buildQuizCards(opts: QuizBuildOptions): QuizCard[] {
  const { categoryKey, categoryName, brand, weekStart, digests } = opts;
  const maxCards = opts.maxCards ?? 8;
  const week = measurementWeek(weekStart);

  // 1) 질문별로 정답 후보(인용 출처가 있는 실제 답변) 수집
  const perQuestion: SourceSentence[][] = [];
  for (const digest of digests) {
    const list: SourceSentence[] = [];
    digest.responses.forEach((response, responseIndex) => {
      if (response.status !== "ok") return;
      if (!response.citations || response.citations.length === 0) return;
      const sentence = extractQuizSentence(response.excerpt, digest.text);
      if (!sentence) return;
      list.push({
        digest,
        responseIndex,
        model_id: response.model_id,
        modelName: response.modelName,
        sentence,
        leadEntity: response.entityNames?.[0]?.trim() || null,
      });
    });
    if (list.length > 0) perQuestion.push(list);
  }

  // 2) 질문을 번갈아 가며 채널이 겹치지 않게 카드 재료를 고른다.
  const picked: SourceSentence[] = [];
  const usedModels = new Set<string>();
  let round = 0;
  while (picked.length < maxCards && round < 6) {
    let addedThisRound = false;
    for (const list of perQuestion) {
      if (picked.length >= maxCards) break;
      const start = (round + picked.length) % list.length;
      let chosen: SourceSentence | null = null;
      for (let step = 0; step < list.length; step += 1) {
        const candidate = list[(start + step) % list.length];
        if (picked.includes(candidate)) continue;
        const key = `${candidate.model_id}|${candidate.sentence}`;
        if (usedModels.has(key)) continue;
        chosen = candidate;
        usedModels.add(key);
        break;
      }
      if (chosen) {
        picked.push(chosen);
        addedThisRound = true;
      }
    }
    round += 1;
    if (!addedThisRound) break;
  }

  const allSentences = perQuestion.flat();
  const cards: QuizCard[] = [];

  for (const src of picked) {
    const primaryCitation = src.digest.responses[src.responseIndex].citations[0];
    if (!primaryCitation) continue;
    const meta = channelMeta(src.model_id, src.modelName);
    const cardId = `${categoryKey}|${src.digest.slug}|${src.model_id}|${hashString(src.sentence) % 9973}`;

    // 다른 질문의 실제 발췌 (질문이 다르므로 이 질문의 답이 아님)
    const otherPool = allSentences.filter((item) => item.digest.slug !== src.digest.slug && item.sentence !== src.sentence);
    const other = otherPool.length > 0 ? otherPool[hashString(cardId) % otherPool.length] : null;
    const promo = pickPromo(brand, categoryName, cardId);

    const correctOption: QuizOption = { text: src.sentence, kind: "answer", note: "" };
    const otherOption: QuizOption | null = other
      ? {
          text: other.sentence,
          kind: "other",
          note: `같은 업종의 다른 질문 “${other.digest.text}”에 대한 실제 AI 답변(${channelMeta(other.model_id, other.modelName).short}) 발췌입니다. 이 질문의 답은 아닙니다.`,
        }
      : null;
    const promoOption: QuizOption = {
      text: promo,
      kind: "promo",
      note: "미인용 일반 홍보 문장입니다. GenRank 2026-52주 AI 답변에서 이 문장은 실제로 쓰이지 않았습니다.",
    };

    const options: QuizOption[] = otherOption ? [correctOption, otherOption, promoOption] : [correctOption, promoOption];
    // 결정적 섞기: 같은 카드가 SSR과 클라이언트에서 항상 같은 순서가 되게 한다.
    const order = options
      .map((option, index) => ({ option, sort: hashString(`${cardId}|${index}|${option.kind}`) }))
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item.option);
    const correctIndex = order.findIndex((option) => option.kind === "answer");
    if (correctIndex < 0) continue;

    cards.push({
      id: cardId,
      categoryKey,
      categoryName,
      questionSlug: src.digest.slug,
      questionText: src.digest.text,
      questionHref: genrankQuestionUrl(src.digest.slug),
      weekStart: weekStart ?? "",
      weekLabel: week?.isoLabel ?? weekStart ?? "",
      weekHref: weekStart ? genrankWeekUrl(weekStart, categoryKey) : null,
      channelId: src.model_id,
      channelName: src.modelName,
      channelShort: meta.short,
      domain: primaryCitation.domain,
      domainType: primaryCitation.type ?? "other",
      domainTypeLabel: citationTypeLabel(primaryCitation.type ?? "other"),
      citationTitle: primaryCitation.title,
      citationUrl: primaryCitation.url,
      leadEntity: src.leadEntity,
      excerpt: cleanAnswerText(src.digest.responses[src.responseIndex].excerpt),
      options: order,
      correctIndex,
    });
  }

  return cards;
}

/** 퀴즈 카드의 정답 문장이 실제로 언급한 브랜드(1순위)를 꺼낸다 — 해설 보조용. */
export function quizAnswerLeader(card: QuizCard, digests: QuestionDigest[]): string | null {
  const digest = digests.find((d) => d.slug === card.questionSlug);
  const response = digest?.responses.find((r) => r.model_id === card.channelId);
  return response?.entityNames?.[0] ?? null;
}

export { containsBrand };
