/**
 * GenRank API v2 실시간 답변 집계 (서버 전용).
 *
 * 핵심 화면의 「AI 답변 누락률 카드」와 판정 바 아래 AI 답변 줄은
 * 미리 만든 파일이 아니라 **지금 이 순간 GenRank API v2 응답**에서 계산한다.
 *
 *   GET /questions/results?slugs={대표 질문 12개 slug}&language=ko
 *     → 대표 질문 12개의 최신 주차 원문 응답(질문×모델 = 72편)을 한 번에 받는다.
 *
 * - 응답에서 통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입 표현이 나온 답변 수와
 *   제품 9종 등장 답변 수를 같은 정규식(`scripts/build-door-data.py`와 동일)으로 센다.
 * - 제품 자체 크기 언급 수는 원문 직접 판독으로 판정한 답변 키(week|question|model) 중
 *   이번 실시간 응답에 실제로 들어 있는 것만 센다(지어내지 않는다).
 * - 캐시: `getLiveAudit()` 는 `'use cache'` + 10분 TTL + 태그 `door-live-audit`.
 *   주차가 바뀌면(더 새로운 week_start 관측) genrank.ts 의 메모리 캐시가 이전 주차 항목을 버리고,
 *   `cacheLife` TTL 이 지나면 다음 요청에서 다시 읽는다.
 * - 실패·빈 응답이면 숫자를 지어내지 않고 `ok:false`(오류) 또는 `source:"empty"` 를 돌려준다.
 *   화면은 "실시간 API 응답을 불러오지 못했습니다 + 재시도 + 저장본 측정 주" 를 정직하게 보여 준다.
 *
 * GENRANK_API_KEY 는 genrank.ts 에서 process.env 로만 읽으며 클라이언트로 전달하지 않는다.
 */

import { cacheLife, cacheTag } from "next/cache";
import doorDataJson from "@/data/door-check-data.json";
import questionsJson from "@/data/door-questions.json";
import snapshotJson from "@/data/rankings-snapshot.json";
import { DOOR_PRODUCTS } from "./door-products";
import { GenRankError, genrankGet, hasApiKey } from "./genrank";
import { measurementWeek } from "./week";

export const LIVE_AUDIT_TAG = "door-live-audit";
/** 10분 TTL — GenRank 무료 키 한도(분당 10회) 안에서 최신 응답을 유지한다. */
export const LIVE_AUDIT_REVALIDATE_SECONDS = 10 * 60;
export const LIVE_AUDIT_ENDPOINT = "GET /api/v2/questions/results?slugs={대표 질문 12개}&language=ko";
export const LIVE_AUDIT_GENRANK_URL = "https://www.genrank.com/ko-kr";

const LIVE_TIMEOUT_MS = 15000;

// ── 정규식: scripts/build-door-data.py 와 같은 정의 ──────────────────────────
const WIDTH_TERMS: { label: string; rx: RegExp }[] = [
  { label: "통로 폭", rx: /통로\s*폭|통로폭/ },
  { label: "복도 폭", rx: /복도\s*폭|복도폭/ },
  { label: "현관 폭", rx: /현관\s*폭|현관폭/ },
  { label: "문 폭", rx: /(?<!주)문\s*폭|문폭/ },
  { label: "문 너비", rx: /문\s*너비/ },
  { label: "문틀", rx: /문틀/ },
];
const BANIP = /(?<![초후중])반입(?!니다)/;
const PASSAGE = /통로\s*폭|통로폭|복도\s*폭|복도폭|현관\s*폭|현관폭|(?<!주)문\s*폭|문폭|문\s*너비|문틀|(?<![초후중])반입(?!니다)/;
const DOOR_OPEN =
  /문\s*(?:을\s*)?(?:열|여는|열림|개폐|열고)|문열림|문\s*여는|도어\s*(?:개폐|열림|열|반경|스윙)|개폐\s*(?:반경|공간|범위|여유)|문짝\s*(?:간섭|여유|공간|반경)|열림\s*(?:반경|공간|여유)|개폐\s*반경/;

/** 제품 9종 — 원문에서 제품 이름을 찾는 정규식 (build-door-data.py 의 pattern 과 동일) */
const PRODUCT_PATTERNS: Record<string, RegExp> = {
  "lg-트롬-오브제컬렉션-워시콤보": /워시콤보|FH25KA|FH25WA/i,
  "lg-b182w13": /B182W13/i,
  "samsung-s95h-oled": /S95H/i,
  "samsung-rt20farl3s9": /RT20FARL3S9/i,
  "lg-b124w14": /B124W14/i,
  "lg-b243w32": /B243W32/i,
  "lg-b245w22": /B245W22/i,
  "lg-fc2521tx6c": /FC2521(?:TX|SX|KX)6C/i,
  "samsung-wd90h25bhw": /WD90H25BHW/i,
};

interface QuestionsJson {
  questions: { slug: string; question: string }[];
}
interface DoorDataJson {
  products: Record<string, { id?: string; name?: string; mentions?: number; sizeMentions?: number; sizeKeys?: string[] }>;
}
interface SnapshotJson {
  weekStart: string;
}

const QUESTIONS = (questionsJson as unknown as QuestionsJson).questions;
const QUESTION_SLUGS = QUESTIONS.map((q) => q.slug);
const DOOR_DATA = doorDataJson as unknown as DoorDataJson;
const SNAPSHOT_WEEK_START = (snapshotJson as unknown as SnapshotJson).weekStart;

export interface LiveProductStat {
  id: string;
  slug: string;
  name: string;
  /** 이번 실시간 응답에서 제품 이름이 나온 답변 수 */
  mentions: number;
  /** 그중 원문 직접 판독으로 이 제품 자체 크기를 말했다고 판정한 답변 수 */
  sizeMentions: number;
}

export interface LiveQuestionStat {
  slug: string;
  question: string;
  answers: number;
  passageAnswers: number;
}

export interface LiveAuditOk {
  ok: true;
  source: "live";
  /** 응답을 계산한 시각 ISO */
  at: string;
  weekStart: string;
  weekIso: string;
  weekShort: string;
  weekFull: string;
  questionCount: number;
  answerCount: number;
  /** 통과 폭·반입 표현이 나온 답변 수 (중복 제거) */
  headline: number;
  /** 반입 치수를 말하지 않은 답변 수 = answerCount - headline */
  missing: number;
  /** 누락률 % (소수 첫째 자리) */
  missingPct: number;
  widthTerms: Record<string, number>;
  banip: number;
  strictTongro: number;
  doorOpen: number;
  products: Record<string, LiveProductStat>;
  questions: LiveQuestionStat[];
  apiEndpoint: string;
  sourceUrl: string;
}

export interface LiveAuditEmpty {
  ok: true;
  source: "empty";
  at: string;
  message: string;
  fallbackWeekShort: string;
  fallbackWeekIso: string;
  apiEndpoint: string;
  sourceUrl: string;
}

export interface LiveAuditError {
  ok: false;
  source: "error";
  at: string;
  code: string;
  error: string;
  fallbackWeekShort: string;
  fallbackWeekIso: string;
  apiEndpoint: string;
  sourceUrl: string;
}

export type LiveAudit = LiveAuditOk | LiveAuditEmpty | LiveAuditError;

interface BulkResultsResponse {
  meta?: { week_start?: string; generated_at?: string };
  results?: {
    question?: { slug?: string; text?: string };
    week_start?: string;
    responses?: {
      model_id?: string;
      week_start?: string;
      status?: string;
      response_text?: string;
    }[];
  }[];
}

function fallbackWeek(): { short: string; iso: string } {
  const wk = measurementWeek(SNAPSHOT_WEEK_START);
  return { short: wk?.short ?? SNAPSHOT_WEEK_START, iso: wk?.isoLabel ?? SNAPSHOT_WEEK_START };
}

function errorAudit(code: string, message: string, at: string): LiveAuditError {
  const fb = fallbackWeek();
  return {
    ok: false,
    source: "error",
    at,
    code,
    error: message,
    fallbackWeekShort: fb.short,
    fallbackWeekIso: fb.iso,
    apiEndpoint: LIVE_AUDIT_ENDPOINT,
    sourceUrl: LIVE_AUDIT_GENRANK_URL,
  };
}

/**
 * GenRank API v2 벌크 응답에서 답변 집계를 계산한다 (순수 함수 — E2E·단위 검증 가능).
 * 정상 응답이 하나도 없으면 null.
 */
export function computeLiveAudit(data: BulkResultsResponse, at: string): LiveAuditOk | null {
  const results = Array.isArray(data.results) ? data.results : [];
  const rows: { slug: string; modelId: string; weekStart: string; text: string }[] = [];
  for (const r of results) {
    const slug = r.question?.slug ?? "";
    for (const resp of r.responses ?? []) {
      if (resp.status !== "ok") continue;
      if (typeof resp.response_text !== "string" || !resp.response_text) continue;
      rows.push({
        slug,
        modelId: resp.model_id ?? "",
        weekStart: resp.week_start ?? r.week_start ?? data.meta?.week_start ?? "",
        text: resp.response_text,
      });
    }
  }
  if (rows.length === 0) return null;

  const widthTerms: Record<string, number> = {};
  for (const term of WIDTH_TERMS) {
    widthTerms[term.label] = rows.filter((r) => term.rx.test(r.text)).length;
  }
  const headline = rows.filter((r) => PASSAGE.test(r.text)).length;
  const banip = rows.filter((r) => BANIP.test(r.text)).length;
  const strictTongro = rows.filter((r) => /통로\s*폭|통로폭/.test(r.text)).length;
  const doorOpen = rows.filter((r) => DOOR_OPEN.test(r.text)).length;

  // 제품별: 등장 답변 수 + (원문 직접 판독 sizeKeys ∩ 이번 실시간 응답)
  const products: Record<string, LiveProductStat> = {};
  for (const p of DOOR_PRODUCTS) {
    const rx = PRODUCT_PATTERNS[p.slug];
    const hits = rows.filter((r) => (rx ? rx.test(r.text) : false));
    const sizeKeys = new Set(DOOR_DATA.products[p.slug]?.sizeKeys ?? []);
    const sizeMentions = hits.filter((r) => sizeKeys.has(`${r.weekStart}|${r.slug}|${r.modelId}`)).length;
    products[p.slug] = {
      id: p.id,
      slug: p.slug,
      name: p.name,
      mentions: hits.length,
      sizeMentions,
    };
  }

  // 질문별
  const questions: LiveQuestionStat[] = QUESTION_SLUGS.map((slug) => {
    const qs = rows.filter((r) => r.slug === slug);
    const qmeta = QUESTIONS.find((q) => q.slug === slug);
    return {
      slug,
      question: qmeta?.question ?? slug,
      answers: qs.length,
      passageAnswers: qs.filter((r) => PASSAGE.test(r.text)).length,
    };
  }).filter((q) => q.answers > 0);

  // 측정 주: 응답 meta.week_start → 가장 많이 나온 week_start 순
  const weekCounts = new Map<string, number>();
  for (const r of rows) if (/^\d{4}-\d{2}-\d{2}$/.test(r.weekStart)) weekCounts.set(r.weekStart, (weekCounts.get(r.weekStart) ?? 0) + 1);
  const weekStart =
    (data.meta?.week_start && /^\d{4}-\d{2}-\d{2}$/.test(data.meta.week_start) ? data.meta.week_start : null) ??
    [...weekCounts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0]?.[0] ??
    SNAPSHOT_WEEK_START;
  const wk = measurementWeek(weekStart);
  const answerCount = rows.length;
  const missing = Math.max(0, answerCount - headline);
  const missingPct = answerCount ? Math.round((missing / answerCount) * 1000) / 10 : 0;

  return {
    ok: true,
    source: "live",
    at,
    weekStart,
    weekIso: wk?.isoLabel ?? weekStart,
    weekShort: wk?.short ?? weekStart,
    weekFull: wk?.full ?? `GenRank 측정 주차 (${weekStart})`,
    questionCount: questions.length,
    answerCount,
    headline,
    missing,
    missingPct,
    widthTerms,
    banip,
    strictTongro,
    doorOpen,
    products,
    questions,
    apiEndpoint: LIVE_AUDIT_ENDPOINT,
    sourceUrl: LIVE_AUDIT_GENRANK_URL,
  };
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new GenRankError(504, "UPSTREAM_TIMEOUT", "GenRank API 응답이 늦어지고 있습니다. 잠시 후 다시 시도해 주세요.")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

/**
 * 지금 GenRank API v2 를 호출해 실시간 집계를 계산한다.
 * - Next 데이터 캐시(`'use cache'`)를 거치지 않으므로 /api/live 재시도 버튼이 진짜로 다시 호출한다.
 * - genrankGet 의 메모리 TTL 캐시(10분, 주차 변경 시 무효화)는 그대로 거친다.
 * - 실패해도 throw 하지 않고 정직한 오류 객체를 돌려준다.
 */
export async function fetchLiveAudit(): Promise<LiveAudit> {
  const at = new Date().toISOString();
  if (!hasApiKey()) {
    return errorAudit("MISSING_API_KEY", "서버에 GenRank API 키(GENRANK_API_KEY)가 없어 실시간 응답을 불러오지 못했습니다. 저장본 측정 주 기준으로 화면은 그대로 동작합니다.", at);
  }
  try {
    const data = await withTimeout(
      genrankGet<BulkResultsResponse>(
        "/questions/results",
        { slugs: QUESTION_SLUGS.join(",") },
        { ttlMs: LIVE_AUDIT_REVALIDATE_SECONDS * 1000 },
      ),
      LIVE_TIMEOUT_MS,
    );
    const computed = computeLiveAudit(data, at);
    if (!computed) {
      const fb = fallbackWeek();
      return {
        ok: true,
        source: "empty",
        at,
        message: "GenRank API가 이번 주 응답을 빈 배열로 돌려줬어요. 아직 이번 주차 집계 전이거나 질문 슬러그가 바뀌었을 수 있어요.",
        fallbackWeekShort: fb.short,
        fallbackWeekIso: fb.iso,
        apiEndpoint: LIVE_AUDIT_ENDPOINT,
        sourceUrl: LIVE_AUDIT_GENRANK_URL,
      };
    }
    return computed;
  } catch (e) {
    if (e instanceof GenRankError) return errorAudit(e.code, e.message, at);
    return errorAudit("UPSTREAM_ERROR", "GenRank API 응답을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.", at);
  }
}

/**
 * SSR 용: `'use cache'` + 10분 TTL + 태그 `door-live-audit`.
 * 10분 안에는 같은 응답을 재사용하고, 태그 무효화(/api/rankings/refresh)나 새 주차 관측 시 다시 읽는다.
 */
export async function getLiveAudit(): Promise<LiveAudit> {
  "use cache";
  cacheLife({ stale: 60, revalidate: LIVE_AUDIT_REVALIDATE_SECONDS, expire: LIVE_AUDIT_REVALIDATE_SECONDS * 6 });
  cacheTag(LIVE_AUDIT_TAG);
  return fetchLiveAudit();
}

/** 판정 바·공유 카드에서 쓰는 제품별 실시간 수치 (없으면 null) */
export function liveProductOf(live: LiveAudit | undefined | null, slug: string): LiveProductStat | null {
  if (!live || !live.ok || live.source !== "live") return null;
  return live.products[slug] ?? null;
}
