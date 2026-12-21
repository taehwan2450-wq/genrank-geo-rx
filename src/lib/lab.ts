import type { ExampleFacts } from "./examples";
import { matchQuestionsForText, buildPatchStudio } from "./patch";
import type {
  CompetitorQuestionView,
  DiagnosisResponse,
  PatchQuestionItem,
  PatchStudioResult,
  QuestionDigest,
} from "./types";

/**
 * AI 인용 쟁탈 실험실 (v7) — 왼쪽에서 "인용 쟁탈 블록"을 켜고 끄면
 * 같은 채점 엔진(buildPatchStudio)이 그 자리에서 다시 계산해
 * (1) 초안 점수·질문 커버리지·출처 유형 적합도, (2) 대상 질문의 인용 문장,
 * (3) 1위 경쟁사가 비어 있는 질문에서 내 초안이 답하게 되는 과정을 보여 준다.
 *
 * 모든 숫자는 GenRank API v2 실측(질문·인용 출처·언급 매트릭스·엔티티 개요)과
 * 로컬 채점 엔진으로만 계산한다. 실제 AI 답변을 새로 생성하지 않는다.
 */

export type HijackBlockId = "summary" | "qHeadings" | "qa" | "compare" | "evidence";

export interface HijackBlock {
  id: HijackBlockId;
  no: string;
  title: string;
  detail: string;
  /** 켰을 때 초안 끝에 붙는 실제 텍스트 */
  text: string;
  /** 이 블록이 채우는 채점 신호 */
  fills: string;
}

export interface LabTargetQuestion {
  slug: string;
  text: string;
  href: string;
  covered: boolean;
  keywords: string[];
  /** 1위 경쟁사의 같은 질문 기록 */
  competitor: CompetitorQuestionView | null;
  /** GenRank가 수집한 그 질문의 실제 AI 답변 요약 */
  digest: QuestionDigest | null;
}

export interface LabState {
  ok: boolean;
  blocks: HijackBlock[];
  currentDraft: string;
  baseScore: number;
  liveScore: number;
  gain: number;
  baseCovered: number;
  liveCovered: number;
  questionTotal: number;
  baseFit: number;
  liveFit: number;
  faqCount: number;
  livePatch: PatchStudioResult;
  target: LabTargetQuestion | null;
  answerSentence: string | null;
  enabled: HijackBlockId[];
  /** 각 블록을 혼자 켰을 때의 점수 (안내용) */
  soloGains: Partial<Record<HijackBlockId, number>>;
}

const NO = ["01", "02", "03", "04", "05"];

function hasBatchim(word: string): boolean {
  const clean = word.replace(/[^\uac00-\ud7a3a-zA-Z0-9]/g, "");
  if (!clean) return false;
  const code = clean.charCodeAt(clean.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 한국어 조사 꼬리: josaTail("서울대학교치과병원", "이가") → "이" */
export function josaTail(word: string, pair: "은는" | "이가" | "을를" | "과와"): string {
  const forms: Record<string, [string, string]> = { 은는: ["은", "는"], 이가: ["이", "가"], 을를: ["을", "를"], 과와: ["과", "와"] };
  const [withBatchim, withoutBatchim] = forms[pair];
  return hasBatchim(word) ? withBatchim : withoutBatchim;
}

/** 한국어 조사: josa("서울대학교치과병원", "이가") → "서울대학교치과병원이" */
export function josa(word: string, pair: "은는" | "이가" | "을를" | "과와"): string {
  return word + josaTail(word, pair);
}

function sectionSlices(after: string) {
  const lines = after.split("\n");
  const marks: { key: string; line: number }[] = [];
  lines.forEach((line, index) => {
    if (line.startsWith("■ ")) {
      if (line.includes("핵심 요약") || line.includes("한눈에 보는")) marks.push({ key: "summary", line: index });
      else if (line.includes("자주 묻는 질문")) marks.push({ key: "faq", line: index });
      else if (line.includes("기본 정보")) marks.push({ key: "table", line: index });
      else if (line.includes("비교·선택 기준")) marks.push({ key: "compare", line: index });
      else if (line.trim() === "■ 근거") marks.push({ key: "evidence", line: index });
    }
  });
  const at = (key: string) => marks.find((m) => m.key === key)?.line ?? -1;
  const nextAfter = (line: number) => {
    const next = marks.map((m) => m.line).filter((n) => n > line).sort((a, b) => a - b)[0];
    return next ?? lines.length;
  };
  return { lines, at, nextAfter };
}

function sliceSection(after: string, key: string): string {
  const { lines, at, nextAfter } = sectionSlices(after);
  const start = at(key);
  if (start < 0) return "";
  let end = nextAfter(start);
  // 근거 섹션은 해시태그 줄 앞에서 끝낸다.
  if (key === "evidence") {
    for (let i = start + 1; i < end; i += 1) {
      if (lines[i].trim().startsWith("#")) {
        end = i;
        break;
      }
    }
  }
  return lines.slice(start, end).join("\n").trim();
}

/** 패치 원고(after)에서 실험실 토글 블록 5개를 꺼낸다. */
export function buildHijackBlocks(diagnosis: DiagnosisResponse, baseDraft: string, basePatch: PatchStudioResult): HijackBlock[] {
  const after = basePatch.manuscript.after;
  const summary = sliceSection(after, "summary");
  const faq = sliceSection(after, "faq");
  const compare = sliceSection(after, "compare");
  const evidence = sliceSection(after, "evidence");

  const faqLines = faq
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("■"));
  const qLines = faqLines.filter((l) => /^Q\d+\./.test(l));
  const pairs: string[] = [];
  for (let i = 0; i < faqLines.length; i += 1) {
    if (/^Q\d+\./.test(faqLines[i])) {
      const a = faqLines[i + 1] && /^A\d+\./.test(faqLines[i + 1]) ? faqLines[i + 1] : "";
      pairs.push(`${faqLines[i]}${a ? `\n${a}` : ""}`);
    }
  }

  const missingCount = basePatch.questionCoverage.missing.length;
  const covered = basePatch.questionCoverage.covered;
  const total = basePatch.questionCoverage.total;
  const topType = basePatch.typeFit.topTypeLabel;
  const fit = basePatch.typeFit.fitPct;
  const leader = diagnosis.competitor?.name ?? diagnosis.rankings.leader?.name ?? "1위 경쟁사";
  const week = basePatch.week?.isoLabel ?? diagnosis.meta.weekStart;

  const blocks: HijackBlock[] = [
    {
      id: "summary",
      no: NO[0],
      title: `핵심 요약 4줄 — 정의·강점·가격·위치`,
      detail: `첫 300자 안에 “${diagnosis.brand.name}는 ~입니다” 정의와 강점·가격·위치를 목록으로 놓습니다. AI가 답을 발췌할 때 가장 먼저 읽는 자리입니다.`,
      text: summary,
      fills: "정의·요약 문장 · 목록·표 구조 · 구체적 수치 · 가격·이용 · 위치",
    },
    {
      id: "qHeadings",
      no: NO[1],
      title: `GenRank 실제 질문 ${qLines.length}개를 질문형 소제목(Q.)으로`,
      detail: `지금 초안이 답하지 못한 질문 ${missingCount}개를 포함해, 이 업종에서 GenRank가 실제로 측정한 질문 ${total}개를 질문 문장 그대로 소제목으로 씁니다. (현재 커버 ${covered}/${total})`,
      text: qLines.join("\n"),
      fills: "질문형 소제목 · 질문 키워드",
    },
    {
      id: "qa",
      no: NO[2],
      title: `질문별 답변 문장 — AI 선호 출처 유형(${topType}) 견본`,
      detail: `각 질문 아래에 ${diagnosis.brand.name}의 강점·비교·수치를 넣어 답합니다. AI 인용 비중이 가장 큰 유형(${topType} ${fit}%)의 발췌 형식에 맞춘 문장입니다.`,
      text: pairs.join("\n\n"),
      fills: "질문 커버리지 · 수치 · 가격 · 비교 · 근거",
    },
    {
      id: "compare",
      no: NO[3],
      title: `1위 ${josa(leader, "과와")}의 선택 기준 비교`,
      detail: `“${leader} vs ${diagnosis.brand.name}” 비교 문장으로 추천형·비교형 질문에 대응합니다. 경쟁사가 강한 기준과 내가 강한 기준을 나눠 씁니다.`,
      text: compare,
      fills: "비교·선택 기준",
    },
    {
      id: "evidence",
      no: NO[4],
      title: `근거 문장 — GenRank 측정 주차 ${week} 명시`,
      detail: `본문 끝에 측정 주차(${week})와 이 업종 AI 인용 응답 수·유형 비중을 밝혀 출처·근거 신호를 채웁니다.`,
      text: evidence,
      fills: "출처·근거 표기",
    },
  ];
  return blocks.filter((b) => b.text.trim().length > 0);
}

export function composeLabDraft(baseDraft: string, blocks: HijackBlock[], enabled: HijackBlockId[]): string {
  const parts = blocks.filter((b) => enabled.includes(b.id)).map((b) => b.text);
  return [baseDraft.trim(), ...parts].join("\n\n").trim();
}

/** 채점 결과에서 대상 질문(1위가 비어 있는 질문 우선)을 고른다. */
export function pickLabTargetQuestion(diagnosis: DiagnosisResponse, livePatch: PatchStudioResult, preferredSlug?: string | null): LabTargetQuestion | null {
  const items = livePatch.questionCoverage.items.filter((q) => !q.synthetic);
  const comp = diagnosis.competitor ?? null;
  const numericWeak = comp
    ? comp.weakQuestions.filter((q) => q.inclusionRate !== null && q.active).sort((a, b) => (a.inclusionRate ?? 1) - (b.inclusionRate ?? 1))
    : [];
  const weakAny = numericWeak[0] ?? comp?.weakQuestions.find((q) => q.active) ?? null;

  // v8: 퀴즈에서 "이 질문의 내 1문장 패치 도전"을 누르면 그 질문을 실험실 대상으로 고정한다.
  let item: PatchQuestionItem | undefined = preferredSlug ? items.find((q) => q.slug === preferredSlug) : undefined;
  if (!item && weakAny) item = items.find((q) => q.slug === weakAny.slug);
  if (!item) item = items.find((q) => !q.covered) ?? items[0];
  if (!item) return null;

  const compQ = comp?.questions.find((q) => q.slug === item.slug) ?? null;
  const digest = (diagnosis.questionDigests ?? []).find((d) => d.slug === item.slug) ?? null;
  return {
    slug: item.slug,
    text: item.text,
    href: `https://www.genrank.com/ko-kr/q/${encodeURIComponent(item.slug)}`,
    covered: item.covered,
    keywords: item.keywords,
    competitor: compQ,
    digest,
  };
}

/** 질문 키워드가 가장 많이 들어간 초안 문장을 "인용 문장"으로 꺼낸다. */
export function findAnswerSentence(draft: string, keywords: string[]): string | null {
  const clean = draft
    .split("\n")
    .map((l) => l.replace(/^[■•·\-*|>\s]+/, "").trim())
    .filter((l) => l.length >= 12 && !/^\|/.test(l) && !/^Q\d+\./.test(l))
    .join("\n");
  const sentences = clean
    .split(/\n|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^A\d+\.\s*/, "").trim())
    .filter((s) => s.length >= 12 && !s.endsWith("?") && !/^Q\d+\./.test(s));
  if (sentences.length === 0) return null;
  let best: { score: number; sentence: string } | null = null;
  for (const sentence of sentences) {
    let score = 0;
    for (const kw of keywords) {
      if (kw && sentence.toLowerCase().includes(kw.toLowerCase())) score += 1;
    }
    if (score > 0 && (!best || score > best.score || (score === best.score && sentence.length < best.sentence.length))) {
      best = { score, sentence };
    }
  }
  if (!best) return null;
  return best.sentence.length > 190 ? `${best.sentence.slice(0, 187)}…` : best.sentence;
}

/** 실험실 전체 상태를 계산한다 (순수 함수 — 서버 렌더와 클라이언트 토글에서 같은 엔진 사용). */
export function buildLabState(
  diagnosis: DiagnosisResponse,
  baseDraft: string,
  enabled: HijackBlockId[],
  facts?: ExampleFacts,
  basePatchIn?: PatchStudioResult,
  preferredSlug?: string | null,
): LabState {
  const trimmed = baseDraft.trim();
  const usable = trimmed.length >= 20;
  const basePatch = basePatchIn ?? buildPatchStudio(diagnosis, trimmed || diagnosis.brand.name, facts);
  const blocks = usable ? buildHijackBlocks(diagnosis, trimmed, basePatch) : [];
  const currentDraft = composeLabDraft(trimmed, blocks, enabled);
  const livePatch = usable ? buildPatchStudio(diagnosis, currentDraft, facts) : basePatch;

  const soloGains: Partial<Record<HijackBlockId, number>> = {};
  if (usable) {
    for (const block of blocks) {
      const soloDraft = composeLabDraft(trimmed, blocks, [block.id]);
      soloGains[block.id] = buildPatchStudio(diagnosis, soloDraft, facts).score.total - basePatch.score.total;
    }
  }

  const target = pickLabTargetQuestion(diagnosis, livePatch, preferredSlug);
  const answerSentence = target && target.covered ? findAnswerSentence(currentDraft, target.keywords) : null;

  return {
    ok: usable,
    blocks,
    currentDraft,
    baseScore: basePatch.score.total,
    liveScore: livePatch.score.total,
    gain: livePatch.score.total - basePatch.score.total,
    baseCovered: basePatch.questionCoverage.covered,
    liveCovered: livePatch.questionCoverage.covered,
    questionTotal: livePatch.questionCoverage.total,
    baseFit: basePatch.typeFit.fitPct,
    liveFit: livePatch.typeFit.fitPct,
    faqCount: livePatch.jsonLd.faqCount,
    livePatch,
    target,
    answerSentence,
    enabled: blocks.filter((b) => enabled.includes(b.id)).map((b) => b.id),
    soloGains,
  };
}

/** 채점 엔진과 같은 질문 매칭으로 "이 초안이 답하는 질문" 수를 센다(검증용). */
export function countCovered(diagnosis: DiagnosisResponse, draft: string): number {
  return matchQuestionsForText(diagnosis, draft).filter((q) => q.covered && !q.synthetic).length;
}

/**
 * 실험실 클라이언트 컴포넌트에 넘기는 경량 진단 객체.
 * buildPatchStudio·주간 요약·실험실 프리뷰가 실제로 읽는 필드만 남겨,
 * 홈 첫 HTML(RSC payload)이 불필요한 reportText·plan·graph·runnerUp 등으로 커지지 않게 한다.
 * (서버에서 계산한 값은 그대로 유지: citations.types·domains[0]·topUrls, rankings, channels 등)
 */
export function slimDiagnosisForLab(d: DiagnosisResponse): DiagnosisResponse {
  // v8: 질문 요약이 5~6개 질문 × 6답변 × 320자로 커져 홈 RSC payload를 부풀리므로,
  // 실험실이 실제로 고를 질문(약한 질문 중 포함률 최저)의 요약 1개만, 발췌·인용을 줄여 넘긴다.
  const comp = d.competitor ?? null;
  const numericWeak = (comp?.weakQuestions ?? [])
    .filter((q) => q.active && q.inclusionRate !== null)
    .sort((a, b) => (a.inclusionRate ?? 1) - (b.inclusionRate ?? 1));
  const targetSlug = numericWeak[0]?.slug ?? comp?.weakQuestions.find((q) => q.active)?.slug ?? d.questions[0]?.slug;
  const slimDigests = (d.questionDigests ?? [])
    .filter((dg) => dg.slug === targetSlug)
    .slice(0, 1)
    .map((dg) => ({
      ...dg,
      responses: dg.responses.map((r) => ({
        ...r,
        entityNames: r.entityNames.slice(0, 1),
        citations: r.citations.slice(0, 1),
        excerpt: r.excerpt.slice(0, 120),
      })),
    }));
  return {
    ok: true,
    category: d.category,
    brand: d.brand,
    meta: d.meta,
    rankings: { total: d.rankings.total, leader: d.rankings.leader, rows: [], myRank: d.rankings.myRank, myScore: d.rankings.myScore },
    channels: d.channels,
    blankChannel: d.blankChannel,
    matrix: { window: d.matrix.window, surfaces: d.matrix.surfaces, rows: [] },
    citations: {
      weekStart: d.citations.weekStart,
      answers: d.citations.answers,
      totals: d.citations.totals,
      types: d.citations.types,
      domains: d.citations.domains.slice(0, 1),
      topUrls: d.citations.topUrls.slice(0, 5),
    },
    graph: { window: null, competitors: [], edges: [], domainFlow: [], sourceDomains: [] },
    questions: d.questions,
    // v9: 홈 RSC payload를 400KB 아래로 유지하려고 competitor도 실험실이 읽는 필드만 남긴다.
    // (CitationLab은 name·questions[].inclusionRate·channels·zeroChannels·mentions·trials,
    //  lab.ts는 weakQuestions[].slug·active·inclusionRate·questions[].slug만 읽는다)
    competitor: slimCompetitor(d.competitor ?? null, targetSlug),
    runnerUp: null,
    questionDigests: slimDigests,
    channelCitationMix: [],
    plan: { actions: [], templates: [] },
    reportText: "",
    source: d.source,
  };
}

function slimCompetitorQuestion(q: CompetitorQuestionView, keepChannels: boolean): CompetitorQuestionView {
  return {
    slug: q.slug,
    text: q.text,
    status: q.status,
    inclusionRate: q.inclusionRate,
    mentions: q.mentions,
    trials: q.trials,
    meanRank: null,
    channels: keepChannels
      ? q.channels.filter((c) => c.trials > 0).map((c) => ({ model_id: c.model_id, short: c.short, mentions: c.mentions, trials: c.trials }))
      : [],
    zeroChannels: q.zeroChannels,
    inCategory: false,
    active: q.active,
    href: "",
  };
}

/** 실험실 대상 질문(약한 질문)의 채널 기록만 남긴다 — 나머지 질문은 포함률 기울 계산에만 쓴다. */
function slimCompetitor(c: DiagnosisResponse["competitor"], targetSlug: string | undefined): DiagnosisResponse["competitor"] {
  if (!c) return c;
  return {
    name: c.name,
    slug: c.slug,
    rank: c.rank,
    score: c.score,
    previousRank: c.previousRank,
    entityId: c.entityId,
    website: c.website,
    citedAnswers: c.citedAnswers,
    inclusionRate4w: c.inclusionRate4w,
    trials4w: c.trials4w,
    mentions4w: c.mentions4w,
    questionsScored: null,
    sources: [],
    questions: c.questions.map((q) => slimCompetitorQuestion(q, q.slug === targetSlug)),
    weakQuestions: c.weakQuestions.slice(0, 3).map((q) => slimCompetitorQuestion(q, q.slug === targetSlug)),
    strongQuestions: [],
    coMentions: [],
    weekStart: c.weekStart,
    href: c.href,
  };
}
