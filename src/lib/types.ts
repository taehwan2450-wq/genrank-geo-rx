import type { ChannelStatus } from "./labels";

/* ───────────────────────────── GenRank API v2 raw shapes (subset we use) ───────────────────────────── */

export interface ApiMeta {
  api_version: string;
  language: string;
  scope: string;
  methodology_version: string | null;
  week_start: string | null;
  generated_at: string | null;
}

export interface ApiCategoryRef {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  geo_mode: string | null;
}

export interface ApiLeader {
  id: string;
  slug: string;
  name: string;
  score: number;
}

export interface ApiCategory extends ApiCategoryRef {
  parent_key?: string | null;
  questions?: number;
  regional_questions?: number;
  brands?: number;
  leaders?: ApiLeader[];
  match?: { kind: string; score: number } | null;
}

export interface ApiCategoriesResponse {
  meta: ApiMeta;
  total: number;
  categories: ApiCategory[];
}

export interface ApiRankingRow {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previous_rank: number | null;
}

export interface ApiRankingsResponse {
  meta: ApiMeta;
  category: ApiCategoryRef;
  week_start: string;
  previous_week: string;
  methodology_version: string;
  total: number;
  offset: number;
  rankings: ApiRankingRow[];
}

export interface ApiMatrixSurface {
  model_id: string;
  name: string;
  role: string;
  weight: number;
}

export interface ApiMatrixCell {
  model_id: string;
  trials: number;
  mentions: number;
}

export interface ApiMatrixRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  pinned: boolean;
  cells: ApiMatrixCell[];
  total: { trials: number; mentions: number };
}

export interface ApiMatrixResponse {
  meta: ApiMeta;
  category: ApiCategoryRef;
  window: { from_week: string; to_week: string };
  surfaces: ApiMatrixSurface[];
  rows: ApiMatrixRow[];
}

export interface ApiCitationModelStat {
  model_id: string;
  responses: number;
  questions: number;
  answers: number;
}

export interface ApiCitationType {
  type: string;
  by_model: ApiCitationModelStat[];
}

export interface ApiCitationUrl {
  url: string;
  title: string | null;
  responses: number;
}

export interface ApiCitationDomain {
  domain: string;
  type: string;
  responses: number;
  questions: number;
  models: number;
  by_model: ApiCitationModelStat[];
  urls: ApiCitationUrl[];
}

export interface ApiCitationAnswer {
  model_id: string;
  asked: number;
  answers: number;
  cited_answers: number;
}

export interface ApiCitationsResponse {
  meta: ApiMeta;
  category: ApiCategoryRef;
  week_start: string | null;
  weeks: string[];
  answers: ApiCitationAnswer[];
  types: ApiCitationType[];
  domains: ApiCitationDomain[];
}

export interface ApiGraphNode {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  answers: number;
}

export interface ApiGraphEdge {
  a: string;
  b: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface ApiGraphResponse {
  meta: ApiMeta;
  category: ApiCategoryRef;
  window: { from_week: string; to_week: string; weeks: number };
  nodes: ApiGraphNode[];
  edges: ApiGraphEdge[];
  sources: {
    domains: { domain: string; type: string; answers: number }[];
    entities: { id: string; slug: string; name: string; rank: number | null }[];
    links: { domain: string; entity_id: string; answers: number }[];
  };
}

export interface ApiQuestion {
  id: string;
  slug: string;
  text: string;
  intent: string | null;
  topic: string | null;
  status: string;
}

export interface ApiQuestionsResponse {
  meta: ApiMeta;
  category: ApiCategoryRef;
  questions: ApiQuestion[];
  total: number;
}

export interface ApiEntitySearchItem {
  id: string;
  slug: string;
  name: string;
  type?: string;
  aliases?: string[];
  website?: string | null;
  categories?: ApiCategoryRef[];
  score_summary?: {
    inclusion_rate_4w: number;
    trials_4w: number;
    mentions_4w: number;
    questions: number;
  };
  match?: { kind: string; score: number };
}

export interface ApiEntitySearchResponse {
  meta: ApiMeta;
  entities: ApiEntitySearchItem[];
}

export interface SampleBundle {
  capturedAt: string;
  categoryKey: string;
  categoryName: string;
  sampleBrand: string;
  rankings: ApiRankingsResponse;
  matrix: ApiMatrixResponse;
  citations: ApiCitationsResponse;
  graph: ApiGraphResponse;
  questions: ApiQuestionsResponse | null;
  sampleBrandEntitySearch: ApiEntitySearchResponse | null;
}

/* ───────────────────────────── Our API shapes ───────────────────────────── */

export interface CategorySlim {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  parent_key: string | null;
  questions: number;
  brands: number;
  leaders: { name: string; score: number }[];
  match: string | null;
}

export interface CategoriesApiResponse {
  ok: true;
  total: number;
  categories: CategorySlim[];
  source: "live" | "snapshot";
  query: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  code?: string;
  retryAfterSeconds?: number;
}

export interface SlotSummary {
  id: string | null;
  slug: string | null;
  name: string;
  rank: number | null;
  pinned: boolean;
  synthetic: boolean;
  cells: { model_id: string; trials: number; mentions: number }[];
  total: { trials: number; mentions: number };
  isMe?: boolean;
}

export interface ChannelDiagnosis {
  model_id: string;
  key: string;
  short: string;
  detail: string;
  color: string;
  badgeClass: string;
  weightPct: number;
  trials: number;
  leaderMentions: number;
  myMentions: number;
  leaderRate: number;
  myRate: number;
  relative: number;
  gapPp: number;
  leaderRateAscRank: number;
  opportunityScore: number;
  status: ChannelStatus;
  isBlank: boolean;
  recommendationKind: "blind" | "gap" | "defend";
  insight: string;
}

export interface RankingRow {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previousRank: number | null;
  scoreGap: number;
  relativeScore: number;
  isLeader: boolean;
  isMe: boolean;
}

export interface CitationTypeShare {
  type: string;
  label: string;
  color: string;
  responses: number;
  share: number;
  byModel: { model_id: string; short: string; responses: number }[];
}

export interface CitationDomainView {
  domain: string;
  type: string;
  typeLabel: string;
  color: string;
  responses: number;
  questions: number;
  models: number;
  share: number;
  urls: { url: string; title: string; responses: number }[];
}

export interface CitationUrlView {
  url: string;
  title: string;
  responses: number;
  domain: string;
  typeLabel: string;
}

export interface CitationsView {
  weekStart: string | null;
  answers: {
    model_id: string;
    short: string;
    asked: number;
    answers: number;
    citedAnswers: number;
  }[];
  totals: { asked: number; answers: number; citedAnswers: number; responses: number };
  types: CitationTypeShare[];
  domains: CitationDomainView[];
  topUrls: CitationUrlView[];
}

export interface CompetitorEdgeView {
  a: string;
  b: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface GraphView {
  window: { from_week: string; to_week: string; weeks: number } | null;
  competitors: { name: string; rank: number | null; answers: number }[];
  edges: CompetitorEdgeView[];
  domainFlow: {
    domain: string;
    type: string;
    typeLabel: string;
    color: string;
    entityName: string;
    entityRank: number | null;
    answers: number;
  }[];
  sourceDomains: { domain: string; typeLabel: string; color: string; answers: number }[];
}

export interface PrescriptionAction {
  priority: number;
  tag: string;
  title: string;
  summary: string;
  why: string;
  steps: string[];
  kpi: string;
  evidence: { label: string; value: string }[];
}

export interface PrescriptionTemplate {
  id: string;
  title: string;
  description: string;
  text: string;
}

export interface DiagnosisResponse {
  ok: true;
  category: {
    key: string;
    name: string;
    nameEn: string;
    level: number;
    url: string;
  };
  brand: {
    input: string;
    name: string;
    matched: boolean;
    matchedInCategory: boolean;
    entityId: string | null;
    slug: string | null;
    rank: number | null;
    score: number | null;
    inTop10: boolean;
    pinned: boolean;
    note: string;
    url: string | null;
    similar: string[];
  };
  meta: {
    weekStart: string;
    previousWeek: string;
    methodologyVersion: string;
    generatedAt: string;
    snapshot: boolean;
    capturedAt: string | null;
  };
  rankings: {
    total: number;
    leader: { id: string; slug: string; name: string; score: number } | null;
    rows: RankingRow[];
    myRank: number | null;
    myScore: number | null;
  };
  channels: ChannelDiagnosis[];
  blankChannel: ChannelDiagnosis | null;
  matrix: {
    window: { from_week: string; to_week: string };
    surfaces: {
      model_id: string;
      short: string;
      detail: string;
      color: string;
      weightPct: number;
    }[];
    rows: SlotSummary[];
  };
  citations: CitationsView;
  graph: GraphView;
  questions: { slug: string; text: string; intent: string; intentLabel: string; topic: string }[];
  plan: {
    actions: PrescriptionAction[];
    templates: PrescriptionTemplate[];
  };
  reportText: string;
  source: {
    label: string;
    url: string;
    apiDocUrl: string;
    note: string;
  };
}

/* ───────────────────────────── GEO Patch Studio shapes ───────────────────────────── */

export interface PatchDimensionScore {
  key: "questions" | "sources" | "format" | "facts";
  label: string;
  score: number;
  max: number;
  summary: string;
}

export interface PatchSignalItem {
  key: string;
  label: string;
  hint: string;
  passed: boolean;
  detail: string;
  typeLabels: string[];
}

export interface PatchQuestionItem {
  slug: string;
  text: string;
  intent: string;
  intentLabel: string;
  covered: boolean;
  keywords: string[];
  matched: string[];
  missing: string[];
  synthetic: boolean;
}

export interface PatchTypeFitItem {
  type: string;
  label: string;
  color: string;
  share: number;
  fit: number;
  required: { key: string; label: string; passed: boolean }[];
  missing: string[];
}

export interface PatchScoreSnapshot {
  total: number;
  grade: string;
  gradeLabel: string;
  dimensions: { questions: number; sources: number; format: number; facts: number };
  questionCovered: number;
  questionTotal: number;
  typeFitPct: number;
  formatCount: number;
}

export interface PatchJsonLd {
  schemaType: "LocalBusiness" | "Service";
  /** <head>에 붙여넣을 <script type="application/ld+json"> 전체 코드 */
  code: string;
  /** 순수 JSON-LD (검증·확장용) */
  json: string;
  faqCount: number;
  notes: string[];
}

export interface PatchManuscript {
  titleSuggestion: string;
  before: string;
  after: string;
  addedBlocks: { title: string; detail: string }[];
  faqQuestionCount: number;
}

export interface PatchSimulation {
  before: PatchScoreSnapshot;
  after: PatchScoreSnapshot;
  gain: number;
  gains: { label: string; before: string; after: string; delta: string; improved: boolean }[];
  newlyCoveredQuestions: string[];
  note: string;
}

export interface PatchStudioResult {
  draftChars: number;
  draftPreview: string;
  contentType: string;
  /** 예시 페이지에서 구체 예시 값(주소·전화·영업시간·가격·강점)으로 대괄호 자리를 채웠는지 */
  exampleFilled?: boolean;
  week: {
    weekStart: string;
    isoLabel: string;
    basisDate: string;
    rangeLabel: string;
    short: string;
    full: string;
  } | null;
  score: {
    total: number;
    grade: string;
    gradeLabel: string;
    verdict: string;
  };
  dimensions: PatchDimensionScore[];
  signals: PatchSignalItem[];
  questionCoverage: {
    covered: number;
    total: number;
    items: PatchQuestionItem[];
    missing: PatchQuestionItem[];
  };
  typeFit: {
    fitPct: number;
    topTypeLabel: string;
    totalResponses: number;
    items: PatchTypeFitItem[];
    actualExampleTitles: { title: string; url: string; domain: string; responses: number; typeLabel: string }[];
  };
  jsonLd: PatchJsonLd;
  manuscript: PatchManuscript;
  simulation: PatchSimulation;
  reportText: string;
}

/* ───────────────────────────── Site Audit (실제 URL 크롤 검사) ───────────────────────────── */

export interface SiteAuditCheck {
  key: string;
  label: string;
  passed: boolean;
  weight: number;
  detail: string;
  hint: string;
}

export interface SiteAuditQuestionHit {
  slug: string;
  text: string;
  covered: boolean;
  keywords: string[];
  matched: string[];
  missing: string[];
}

export interface SiteAuditJoined {
  questionTotal: number;
  questionCovered: number;
  questionHits: SiteAuditQuestionHit[];
  domain: {
    host: string;
    inCitations: boolean;
    responses: number;
    questions: number;
    models: number;
    citationsTotalResponses: number;
    citationsDomainCount: number;
    rank: number | null;
  };
  topCitationDomains: { domain: string; responses: number; typeLabel: string }[];
  topTypeLabel: string | null;
  topTypeShare: number | null;
  /** 이 페이지 × GenRank 데이터 교차로만 알 수 있는 사실 문장 */
  facts: string[];
  checks: { key: string; label: string; passed: boolean; detail: string }[];
}

export interface SiteAuditResult {
  ok: boolean;
  requestedUrl: string;
  finalUrl: string | null;
  host: string | null;
  status: number | null;
  fetchedAt: string;
  elapsedMs: number;
  bytes: number;
  contentType: string | null;
  error: string | null;
  title: string | null;
  titleLength: number;
  metaDescription: string | null;
  metaDescriptionLength: number;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterCard: string | null;
  canonical: string | null;
  robots: string | null;
  lang: string | null;
  hasViewport: boolean;
  h1: string[];
  h2Count: number;
  h3Count: number;
  imgCount: number;
  imgAltCount: number;
  jsonLdBlocks: number;
  jsonLdTypes: string[];
  faqQuestionCount: number;
  hasLocalBusiness: boolean;
  hasService: boolean;
  hasOrganization: boolean;
  textLength: number;
  /** 페이지 본문 발췌(최대 400자) — 크롤이 실제로 무엇을 읽었는지 증빙 */
  textPreview: string;
  checks: SiteAuditCheck[];
  score: number;
  summary: string;
  /** GenRank 데이터와 결합한 결과 (업종이 함께 주어질 때만) */
  joined?: SiteAuditJoined;
}

export interface PatchApiResponse {
  ok: true;
  diagnosis: DiagnosisResponse;
  patch: PatchStudioResult;
  /** 내 홈페이지 URL을 함께 넣었을 때만 반환 */
  siteAudit?: SiteAuditResult | null;
}
