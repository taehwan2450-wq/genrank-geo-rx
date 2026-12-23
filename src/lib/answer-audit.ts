/**
 * v14 「데이터 실측」 번들 — projects/genrank-geo-rx-research/v14/answers.jsonl
 * (GenRank API v2 답변 원문 정상 3,496편)에서 v14/build_bundle.py 가 직접 집계한
 * src/data/answer-audit-v14.json 을 그대로 읽는다. 여기서 숫자를 손으로 고치지 않는다.
 */
import raw from "@/data/answer-audit-v14.json";

export interface AuditMeta {
  collectedAt: string;
  periodStart: string;
  periodEnd: string;
  weeks: string[];
  fullWeeks: string[];
  questions: number;
  answersTotal: number;
  answersOk: number;
  answersEmpty: number;
  models: number;
  modelsWeekly: number;
  source: string;
  sourceUrl: string;
  apiEndpoint: string;
  method: string;
}
export interface AuditMetric {
  key: string;
  label: string;
  count: number;
  pct: number;
  note: string;
  emph?: boolean;
}
export interface AuditSpaceKeyword {
  label: string;
  count: number;
  pct: number;
}
export interface AuditSpotlight {
  slug: string;
  question: string;
  url: string;
  n: number;
  unit: number;
  zero: number;
  allN: number;
  allUnit: number;
}
export interface AuditModel {
  model: string;
  n: number;
  unit: number;
  unitPct: number;
  small: number;
  smallNoUnit: number;
  smallNoUnitPct: number;
  note: string;
}
export interface AuditSubset {
  key: string;
  label: string;
  n: number;
  unit: number;
  unitPct: number;
  inst: number;
  instPct: number;
  small: number;
  smallNoUnit: number;
  smallNoUnitPct: number;
}
export interface AuditQuote {
  id: string;
  label: string;
  model: string;
  week: string;
  question: string;
  slug: string;
  url: string;
  excerpt: string;
  tail: string;
  note: string;
}
export interface AuditAxisSwap {
  model: string;
  weeks: string[];
  fixedWeek: string;
  question: string;
  slug: string;
  url: string;
  aiText: string;
  official: string;
  aiDepthCm: number;
  officialDepthCm: number;
  fixedText: string;
  hasFixed: boolean;
}
export interface AuditSpecRow {
  slug: string;
  category: string;
  item: string;
  official: string;
  answersMentioning: number;
  answersWithCmMmNear: number;
  zero: boolean;
  entityUrl: string;
}
export interface AuditBundle {
  meta: AuditMeta;
  headline: {
    text: string;
    small: number;
    smallNoUnit: number;
    smallNoUnitPct: number;
    wonroom: number;
    wonroomNoUnit: number;
    wonroomNoUnitPct: number;
    unit: number;
    unitPct: number;
    n: number;
    questions: number;
    period: string;
  };
  metrics: AuditMetric[];
  spaceKeywords: AuditSpaceKeyword[];
  spotlights: AuditSpotlight[];
  models: AuditModel[];
  subsets: AuditSubset[];
  quotes: AuditQuote[];
  axisSwap: AuditAxisSwap;
  specs: AuditSpecRow[];
}

export const AUDIT = raw as unknown as AuditBundle;
export const AUDIT_SPEC_BY_SLUG: Record<string, AuditSpecRow> = Object.fromEntries(
  AUDIT.specs.map((s) => [s.slug, s]),
);
export const HEADLINE_TEXT = AUDIT.headline.text;
export const AUDIT_SOURCE_LINE = `출처: GenRank.com · ${AUDIT.meta.periodStart}~${AUDIT.meta.periodEnd.slice(5)} 실측(${AUDIT.meta.answersOk.toLocaleString("en-US")}편)`;
export const GENRANK_KO_URL = "https://www.genrank.com/ko-kr";

export function genrankQuestionUrl(slug: string): string {
  return `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
}
