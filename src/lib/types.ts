import type { ChannelStatus } from "./labels";
import type { ExampleFacts } from "./examples";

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

/* ── 엔티티 개요(경쟁사 인용 역설계 · 0-언급 질문 발굴용, v7) ── */

export interface ApiEntityOverviewQuestionModel {
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number | null;
}

export interface ApiEntityOverviewQuestion {
  slug: string;
  text: string;
  status: string;
  from_week?: string;
  to_week?: string;
  inclusion_rate_4w: number;
  mean_rank: number | null;
  models?: ApiEntityOverviewQuestionModel[];
}

export interface ApiEntityOverviewSource {
  domain: string;
  type: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface ApiEntityOverview {
  meta: ApiMeta;
  entity: {
    id: string;
    slug: string;
    name: string;
    type?: string;
    description?: string;
    website?: string | null;
    score_summary?: { inclusion_rate_4w: number; trials_4w: number; mentions_4w: number; questions: number };
    site?: { host?: string | null; cited_answers?: number | null } | null;
  };
  categories?: { key: string; name_ko: string; rank: number; total?: number; score?: number; mentions_4w?: number; questions?: number }[];
  questions: ApiEntityOverviewQuestion[];
  co_mentions?: { id?: string; slug?: string; name: string; answers: number; questions: number; surfaces: number }[];
  sources?: ApiEntityOverviewSource[];
}

/* ── 질문별 실제 AI 답변 원문 응답 (v8 퀴즈·역설 탐지기용, GET /questions/{slug}/results) ── */
export interface ApiQuestionResultModel {
  model_id: string;
  name: string;
  provider: string;
  weight: number;
  web_search?: boolean;
  collection?: string;
}

export interface ApiQuestionResultResponse {
  model_id: string;
  measured_at?: string;
  week_start?: string;
  route?: string;
  search_location?: string | null;
  response_text: string;
  entities: { id: string; slug: string; name: string; rank: number | null; role?: string }[];
  citations: { url: string; domain: string; title: string | null; type: string | null }[];
  status: string;
}

export interface QuestionResultsResponse {
  meta: ApiMeta;
  question: {
    id: string;
    slug: string;
    text: string;
    status: string;
    replaced_by?: string | null;
    region_id?: string | null;
    intent?: string | null;
    topic?: string | null;
    categories?: string[];
  };
  week_start: string;
  methodology_version?: string;
  models: ApiQuestionResultModel[];
  responses: ApiQuestionResultResponse[];
  cells_4w?: unknown;
  entities?: { id: string; slug: string; name: string }[];
}

/* ── 질문별 실제 AI 답변 요약 (v7) ── */

export interface QuestionAnswerDigest {
  model_id: string;
  modelName: string;
  status: string;
  entityNames: string[];
  entityCount: number;
  citations: { domain: string; title: string | null; url: string | null; type: string | null }[];
  citationCount: number;
  excerpt: string;
}

export interface QuestionDigest {
  slug: string;
  text: string;
  weekStart: string | null;
  capturedAt: string;
  responses: QuestionAnswerDigest[];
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
  /** v7: 1위·2위 브랜드 엔티티 개요(질문별 포함률·언급 채널·인용 출처) */
  topBrandOverview?: ApiEntityOverview | null;
  runnerUpOverview?: ApiEntityOverview | null;
  /** v7: 활성 질문 상위 2개의 실제 AI 답변 요약(모델별 인용 도메인·언급 브랜드·발췌) */
  questionDigests?: QuestionDigest[] | null;
  enrichedAt?: string | null;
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
  /** v7: 1위 경쟁사 인용 역설계 — 4주 포함률·빈 질문·인용 출처 스택 (엔티티 개요 응답 기반) */
  competitor?: CompetitorView | null;
  /** v7: 2위 브랜드와의 대조(자사 도메인 인용 여부 등) */
  runnerUp?: CompetitorView | null;
  /** v7: 대상 질문의 실제 AI 답변 요약(인용 도메인·언급 브랜드·발췌) */
  questionDigests?: QuestionDigest[];
  /** v7: 채널별 인용 출처 유형 구성 (citations.types[].by_model 기준) */
  channelCitationMix?: ChannelCitationMix[];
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

/* ── 경쟁사 인용 역설계 (v7) ── */

export interface CompetitorSourceView {
  domain: string;
  type: string;
  typeLabel: string;
  answers: number;
  questions: number;
  surfaces: number;
  href: string;
}

export interface CompetitorQuestionView {
  slug: string;
  text: string;
  status: string;
  /** 4주 포함률(0~1). 측정된 질문이 상위 10개 밖이면 null */
  inclusionRate: number | null;
  mentions: number;
  trials: number;
  meanRank: number | null;
  /** 주 채널별 언급 기록 */
  channels: { model_id: string; short: string; mentions: number; trials: number }[];
  zeroChannels: number;
  /** 이 업종 /categories/{key}/questions 의 활성 질문인지 */
  inCategory: boolean;
  active: boolean;
  href: string;
}

export interface CompetitorView {
  name: string;
  slug: string;
  rank: number;
  score: number;
  previousRank: number | null;
  entityId: string | null;
  website: string | null;
  citedAnswers: number | null;
  inclusionRate4w: number | null;
  trials4w: number | null;
  mentions4w: number | null;
  questionsScored: number | null;
  sources: CompetitorSourceView[];
  questions: CompetitorQuestionView[];
  /** 활성 질문 중 1위 포함률이 낮은(빈) 질문 — 오름차순 */
  weakQuestions: CompetitorQuestionView[];
  /** 활성 질문 중 1위가 독점하는 질문 — 내림차순 */
  strongQuestions: CompetitorQuestionView[];
  coMentions: { name: string; slug: string | null; answers: number; questions: number; surfaces: number }[];
  weekStart: string | null;
  href: string;
}

export interface ChannelCitationMix {
  model_id: string;
  short: string;
  weightPct: number;
  answers: number;
  citedAnswers: number;
  citeRate: number;
  /** 'other'를 제외한 유형별 응답 수(많은 순) */
  types: { type: string; label: string; responses: number; share: number; color: string }[];
  otherResponses: number;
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
  /** 예시 페이지(정적 예시 브랜드·예시 초안)에서만 채워지는 구체 예시 값 — 실험실 블록을 예시 값으로 계산 */
  exampleFacts?: ExampleFacts;
}
