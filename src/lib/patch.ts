import {
  INTENT_LABELS,
  citationTypeColor,
  citationTypeLabel,
  fmtInt,
  fmtPct,
} from "./labels";
import type { ExampleFacts } from "./examples";
import { summarizeWeeklyChange } from "./weekly";
import { measurementWeek } from "./week";
import type {
  DiagnosisResponse,
  PatchDimensionScore,
  PatchJsonLd,
  PatchManuscript,
  PatchQuestionItem,
  PatchScoreSnapshot,
  PatchSignalItem,
  PatchSimulation,
  PatchStudioResult,
  PatchTypeFitItem,
} from "./types";

/* ───────────────────────────── 공통 상수 ───────────────────────────── */

const MAX_DRAFT_CHARS = 3000;
export const MIN_DRAFT_CHARS = 20;

export function clampDraft(raw: string): string {
  return raw.replace(/\r\n/g, "\n").trim().slice(0, MAX_DRAFT_CHARS);
}

const STOPWORDS = new Set([
  "추천",
  "추천해",
  "추천해줘",
  "추천해줘요",
  "추천해주세요",
  "알려줘",
  "알려줘요",
  "알려주세요",
  "해줘",
  "주세요",
  "어디야",
  "어디",
  "가장",
  "제일",
  "좋은",
  "좋은지",
  "좋나요",
  "잘하는",
  "잘",
  "있어",
  "있어요",
  "있나요",
  "있는",
  "있을까",
  "있을까요",
  "뭐",
  "뭐가",
  "뭐야",
  "뭐지",
  "중에",
  "때",
  "때문",
  "곳",
  "어떤",
  "어떤가요",
  "어떤지",
  "어때",
  "어때요",
  "인가요",
  "인가",
  "무엇",
  "무엇인가요",
  "건가요",
  "순위",
  "브랜드",
  "브랜드는",
  "및",
  "처음",
  "경우",
  "정도",
  "위해",
  "통해",
  "대한",
  "매우",
  "더",
  "덜",
  "안",
  "못",
  "왜",
  "어떻게",
  "언제",
  "얼마",
  "얼마나",
  "어느",
  "누구",
  "한다면",
  "한다",
  "이다",
  "입니다",
  "하는",
  "하기",
  "하게",
  "한",
  "할",
  "해",
  "되는",
  "수",
  "있는지",
  "편한",
  "편리한",
  "맛있어",
  "맛있는",
  "맛집",
  "유명한",
  "먹기",
  "다니기",
  "쓰기",
  "열기",
  "운영하기",
  "입점하기",
  "판매할",
  "만들기에",
  "진료받기",
  "보기로",
  "가장",
  "좋아",
  "좋아요",
  "가능",
  "가능한",
  "등",
  "쪽",
  "편",
]);

const PARTICLE_SUFFIXES = [
  "에서",
  "에게",
  "으로",
  "까지",
  "부터",
  "이나",
  "보다",
  "처럼",
  "하기",
  "하게",
  "하는",
  "할",
  "해",
  "은",
  "는",
  "이",
  "가",
  "을",
  "를",
  "의",
  "에",
  "와",
  "과",
  "도",
  "만",
  "로",
  "랑",
  "나",
];

/**
 * 질문 단어 → 초안에서 찾아볼 동의 표현(부분 문자열) 확장.
 * 질문 토큰이 key로 시작하면 이 목록도 함께 검사한다.
 */
const SYNONYMS: Record<string, string[]> = {
  합리적: ["합리", "저렴", "가성비", "가격", "비용"],
  합리: ["합리", "저렴", "가성비", "가격", "비용"],
  저렴: ["저렴", "가성비", "합리", "가격", "비용"],
  자연스럽: ["자연스럽", "자연", "심미", "티나지", "어색하지"],
  유명: ["유명", "인지도", "잘 알려", "대표"],
  신뢰: ["신뢰", "믿음", "안전", "안심", "인증"],
  어린: ["어린이", "소아", "키즈", "아동"],
  진료: ["진료", "상담", "치료", "검진"],
  가격: ["가격", "비용", "요금", "이용권", "가격표", "만원", "원부터", "할인", "정기권", "월정액", "수수료"],
  비용: ["비용", "가격", "요금", "저렴", "합리", "수수료"],
  수술: ["수술", "시술"],
  치료: ["치료", "진료", "시술"],
  네트워크: ["네트워크", "지점", "체인", "분원"],
  창업: ["창업", "개업", "점주", "가맹"],
  다이어트: ["다이어트", "저칼로리", "건강식", "샐러드"],
  샐러드: ["샐러드"],
  햄버거: ["햄버거", "버거"],
  수험생: ["수험생", "학생", "수능", "고3"],
  프리미엄: ["프리미엄", "고급", "독서실"],
  노트북: ["노트북", "콘센트", "와이파이", "wifi"],
  스터디룸: ["스터디룸", "스터디 룸", "회의실"],
  이용권: ["이용권", "요금제", "정기권", "시간제"],
  초보자: ["초보", "처음", "입문", "쉬운"],
  온라인: ["온라인", "인터넷", "비대면"],
  스토어: ["스토어", "쇼핑몰", "몰"],
  쇼핑몰: ["쇼핑몰", "스토어", "몰"],
  오픈마켓: ["오픈마켓", "마켓", "입점"],
  입점: ["입점", "오픈마켓", "판매자"],
  해외: ["해외", "글로벌", "직구", "역직구"],
  라이브커머스: ["라이브커머스", "라이브", "방송"],
  운영: ["운영", "관리", "정산"],
  판매: ["판매", "셀러", "입점"],
  적은: ["적은", "저렴", "합리", "가성비"],
  프랜차이즈: ["프랜차이즈", "체인", "가맹", "지점"],
  투명교정: ["투명교정", "투명 교정", "인비절라인"],
  라미네이트: ["라미네이트", "라미네이트 치아"],
  치아미백: ["치아미백", "미백"],
  잇몸: ["잇몸", "치주"],
  사랑니: ["사랑니", "매복치"],
  발치: ["발치"],
  족발: ["족발", "보쌈"],
  보쌈: ["보쌈", "족발"],
  치킨: ["치킨", "닭강정"],
  피자: ["피자"],
  떡볶이: ["떡볶이", "분식"],
  마라탕: ["마라탕", "마라"],
};

const TYPE_EXPECTATIONS: Record<string, string[]> = {
  portal: ["questionHeadings", "list", "numbers", "summary"],
  social: ["summary", "numbers"],
  community: ["questionHeadings", "compare", "list"],
  directory: ["location", "price", "brandMention"],
  shopping: ["price", "numbers", "list", "brandMention"],
  media: ["numbers", "evidence", "brandMention"],
  reference: ["summary", "list", "evidence"],
  public: ["evidence", "location", "brandMention"],
  other: ["brandMention", "summary", "list", "evidence", "location"],
};

const DEFAULT_EXPECTATION = ["summary", "list", "brandMention"];

const SIGNAL_META: Record<string, { label: string; hint: string }> = {
  questionHeadings: {
    label: "질문형 소제목",
    hint: "AI가 묻는 질문을 그대로 소제목(Q.)으로 쓰면 질문-문서 연결이 쉬워집니다.",
  },
  summary: {
    label: "정의·요약 문장",
    hint: "첫 300자 안에 ‘A는 ~입니다’ 형태의 한 문장 정의를 넣으세요.",
  },
  list: {
    label: "목록·표 구조",
    hint: "불릿(·, -)이나 표(|)로 정보를 구조화하면 AI가 발췌하기 쉽습니다.",
  },
  numbers: {
    label: "구체적 수치",
    hint: "가격·건수·비율·인원 등 숫자+단위를 2개 이상 넣으세요.",
  },
  price: {
    label: "가격·이용 정보",
    hint: "가격·요금·이용권 등 비용 정보를 숫자와 함께 적으세요.",
  },
  location: {
    label: "위치·영업시간·연락처",
    hint: "주소·영업시간·전화/예약 중 2개 이상을 적어 AI가 사실을 교차 확인하게 하세요.",
  },
  compare: {
    label: "비교·선택 기준",
    hint: "“A vs B”, 장단점, 선택 기준을 넣으면 비교형 질문에 인용됩니다.",
  },
  evidence: {
    label: "출처·근거 표기",
    hint: "수치나 주장에 출처·기준을 밝히면 신뢰도 높은 출처로 분류됩니다.",
  },
  brandMention: {
    label: "브랜드명 명시",
    hint: "초안 본문에 가게·서비스 이름을 정확히 적으세요.",
  },
};

const FORMAT_MAX = 20;
const FACTS_MAX = 10;

/* ───────────────────────────── 텍스트 도우미 ───────────────────────────── */

interface Keyword {
  label: string;
  term: string;
}

interface Ctx {
  categoryKey: string;
  categoryName: string;
  brandName: string;
  leaderName: string;
  categoryTokens: Set<string>;
  brandTokens: Set<string>;
  questions: PatchQuestionItem[];
}

function cleanPunct(text: string): string {
  return text.replace(/[?!.,"'“”‘’()[\]{}·/…~]/g, " ");
}

function stripPlaceholders(text: string): string {
  return text.replace(/\[[^\]]*\]/g, " ");
}

function compactOf(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

function hasBatchim(word: string): boolean {
  const clean = word.replace(/[^가-힣a-zA-Z0-9]/g, "");
  if (!clean) return false;
  const code = clean.charCodeAt(clean.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 한국어 조사 선택: josa("미소플러스치과", "을를") → "미소플러스치과를" */
function josa(word: string, pair: "은는" | "이가" | "을를" | "과와"): string {
  const forms: Record<typeof pair, [string, string]> = {
    은는: ["은", "는"],
    이가: ["이", "가"],
    을를: ["을", "를"],
    과와: ["과", "와"],
  };
  const [withBatchim, withoutBatchim] = forms[pair];
  return word + (hasBatchim(word) ? withBatchim : withoutBatchim);
}

function stripSuffix(token: string): string {
  for (const suffix of PARTICLE_SUFFIXES) {
    if (token.length - suffix.length >= 2 && token.endsWith(suffix)) {
      return token.slice(0, token.length - suffix.length);
    }
  }
  return token;
}

function tokenSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[\s/·]+/)
      .map((token) => cleanPunct(token).trim())
      .filter((token) => token.length >= 2),
  );
}

function extractKeywords(questionText: string, ctx: Pick<Ctx, "categoryTokens" | "brandTokens">): Keyword[] {
  const rawTokens = cleanPunct(questionText)
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
  const out: Keyword[] = [];
  const seen = new Set<string>();
  for (const token of rawTokens) {
    if (token.length < 2) continue;
    if (STOPWORDS.has(token)) continue;
    if (ctx.categoryTokens.has(token) || ctx.brandTokens.has(token)) continue;
    const term = stripSuffix(token);
    if (term.length < 2) continue;
    if (STOPWORDS.has(term)) continue;
    if (ctx.categoryTokens.has(term) || ctx.brandTokens.has(term)) continue;
    if (seen.has(term)) continue;
    seen.add(term);
    // 3글자 이하에서 ‘이/가’로 끝나는 단어(어린이·사랑니 등)는 원형을 그대로 보여준다.
    const keepOriginal = token.length < 4 && (token.endsWith("이") || token.endsWith("가"));
    out.push({ label: keepOriginal ? token : term, term });
  }
  return out;
}

function matchTerms(term: string): string[] {
  const terms = new Set<string>([term]);
  for (const [key, synonyms] of Object.entries(SYNONYMS)) {
    if (term.startsWith(key)) {
      for (const synonym of synonyms) terms.add(synonym);
    }
  }
  return [...terms];
}

function isKeywordMatched(term: string, lowerText: string, compactText: string): boolean {
  for (const candidate of matchTerms(term)) {
    if (lowerText.includes(candidate)) return true;
    const compactCandidate = candidate.replace(/\s+/g, "");
    if (compactCandidate.length >= 2 && compactText.includes(compactCandidate)) return true;
  }
  return false;
}

/* ───────────────────────────── 신호 평가 ───────────────────────────── */

interface SignalEval {
  key: string;
  passed: boolean;
  detail: string;
  /** numbers 신호의 수치 개수 */
  count?: number;
}

interface SignalBundle {
  evals: Record<string, SignalEval>;
  questionHeadingsCount: number;
  numbersCount: number;
  locationCount: number;
  keywordMentions: number;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let index = 0;
  while (true) {
    const found = haystack.indexOf(needle, index);
    if (found === -1) break;
    count += 1;
    index = found + needle.length;
  }
  return count;
}

function evaluateSignals(rawText: string, ctx: Ctx): SignalBundle {
  // [대괄호] 자리표시자는 실제 정보를 채우기 전까지는 신호로 인정하지 않는다.
  const text = stripPlaceholders(rawText);
  const lower = text.toLowerCase();
  const compact = compactOf(text);

  const questionLines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.includes("?") || /^(Q\d*\s*[.)]|질문\s*\d*[.)])/i.test(line));
  const questionHeadingsCount = questionLines.length;

  const numbersMatches = text.match(/\d+(?:\.\d+)?\s*(?:만원|원|%|명|개|년|개월|회|건|점|층|인|종|곳|배)/g) ?? [];
  const numbersCount = numbersMatches.length;

  const firstSection = text.slice(0, 400);
  const summaryPassed = /(은|는|이란|란)\s*[^.!?\n]{2,80}(입니다|이에요|예요|이다)(\.|\s|$)/.test(firstSection) ||
    /(소개합니다|제공합니다|운영합니다)/.test(firstSection);

  const listPassed = /(^|\n)\s*(?:[-•*·]|\d+[.)]|\||■|▶)/m.test(text);

  const pricePassed =
    /(?:\d[\d,]*\s*(?:원|만원)|원부터|가격표|요금표)/.test(text) ||
    /(?:가격|비용|요금|이용권|월정액|수수료|시술비|할인|정기권)[^.\n]{0,16}\d[\d,]*\s*(?:원|만원|%)/.test(text);

  const locPassed = /(주소|위치|오시는\s*길|서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|전라|경상|제주|강남|홍대|판교|지점|\d+호선|[가-힣]{1,4}역(?:\s|,|\.|$))/.test(text);
  const hoursPassed = /(영업시간|진료\s*시간|상담\s*시간|오전|오후|평일|주말|24시간|브레이크타임|휴무)/.test(text);
  const contactPassed = /(전화|문의|예약|카카오톡|카카오채널|네이버\s*예약|인스타|DM|링크)/i.test(text);
  const locationCount = (locPassed ? 1 : 0) + (hoursPassed ? 1 : 0) + (contactPassed ? 1 : 0);
  const locationPassed = locationCount >= 2;

  const comparePassed = /(비교|vs\.?|차이|장단점|장점|단점|선택\s*기준|유리|달리)/i.test(text);
  const evidencePassed = /(출처|근거|조사|통계|발표|연구|데이터|리포트|설문|genrank)/i.test(text);

  const brandLower = ctx.brandName.toLowerCase();
  const brandPassed = brandLower.length >= 2 && (lower.includes(brandLower) || compact.includes(compactOf(brandLower)));

  const keywordMentions =
    countOccurrences(lower, brandLower) +
    [...ctx.categoryTokens].reduce((sum, token) => sum + countOccurrences(lower, token), 0);

  const evals: Record<string, SignalEval> = {
    questionHeadings: {
      key: "questionHeadings",
      passed: questionHeadingsCount >= 2,
      detail:
        questionHeadingsCount >= 2
          ? `질문형 소제목 ${questionHeadingsCount}개`
          : questionHeadingsCount === 1
            ? "질문형 소제목 1개 (2개 이상 필요)"
            : "질문형 소제목 없음",
    },
    summary: {
      key: "summary",
      passed: summaryPassed,
      detail: summaryPassed ? "첫 문단에 정의·요약 문장 있음" : "첫 문단에 ‘~은/는 …입니다’ 정의문 없음",
    },
    list: {
      key: "list",
      passed: listPassed,
      detail: listPassed ? "목록·표 구조 있음" : "목록·표 구조 없음",
    },
    numbers: {
      key: "numbers",
      passed: numbersCount >= 2,
      detail:
        numbersCount >= 2
          ? `구체적 수치 ${numbersCount}개`
          : numbersCount === 1
            ? "구체적 수치 1개 (2개 이상 필요)"
            : "구체적 수치 없음",
      count: numbersCount,
    },
    price: {
      key: "price",
      passed: pricePassed,
      detail: pricePassed ? "가격·비용 정보 있음" : "가격·비용 정보 없음",
    },
    location: {
      key: "location",
      passed: locationPassed,
      detail: locationPassed
        ? `위치·영업시간·연락처 중 ${locationCount}개 포함`
        : `위치·영업시간·연락처 ${locationCount}개 (2개 이상 필요)`,
    },
    compare: {
      key: "compare",
      passed: comparePassed,
      detail: comparePassed ? "비교·선택 기준 있음" : "비교·선택 기준 없음",
    },
    evidence: {
      key: "evidence",
      passed: evidencePassed,
      detail: evidencePassed ? "출처·근거 표기 있음" : "출처·근거 표기 없음",
    },
    brandMention: {
      key: "brandMention",
      passed: brandPassed,
      detail: brandPassed ? `‘${ctx.brandName}’ 이름 명시됨` : `‘${ctx.brandName}’ 이름이 초안에 없습니다`,
    },
  };

  return { evals, questionHeadingsCount, numbersCount, locationCount, keywordMentions };
}

/* ───────────────────────────── 채점 ───────────────────────────── */

interface DraftAnalysis {
  signals: SignalBundle;
  questionItems: PatchQuestionItem[];
  covered: number;
  questionTotal: number;
  typeFitItems: PatchTypeFitItem[];
  weightedFit: number;
  fitPct: number;
  dimensions: { questions: number; sources: number; format: number; facts: number };
  score: number;
}

function analyzeText(rawText: string, ctx: Ctx, citationsTypes: DiagnosisResponse["citations"]["types"]): DraftAnalysis {
  const text = stripPlaceholders(rawText);
  const brandLowerForMatch = ctx.brandName.toLowerCase();
  // 브랜드 이름 안의 단어(예: ‘셀러허브스토어’의 ‘스토어’)가 질문 키워드를 커버한 것으로 잡히지 않게 비운다.
  const lower = brandLowerForMatch.length >= 2 ? text.toLowerCase().split(brandLowerForMatch).join(" ") : text.toLowerCase();
  const compact = compactOf(lower);
  const signals = evaluateSignals(rawText, ctx);

  const questionItems = ctx.questions.map((question) => {
    const keywords = extractKeywords(question.text, ctx);
    const matched: string[] = [];
    const missing: string[] = [];
    for (const keyword of keywords) {
      if (isKeywordMatched(keyword.term, lower, compact)) matched.push(keyword.label);
      else missing.push(keyword.label);
    }
    // 키워드가 하나도 없는 아주 짧은 질문은 이름 자체로 커버 여부를 판단한다.
    const needed = keywords.length === 0 ? 0 : Math.max(1, Math.ceil(keywords.length * 0.6));
    const covered = keywords.length === 0 ? true : matched.length >= needed;
    return {
      ...question,
      keywords: keywords.map((keyword) => keyword.label),
      matched: covered ? matched : matched,
      missing: covered ? [] : (missing.length > 0 ? missing : keywords.map((keyword) => keyword.label)),
      covered,
    };
  });
  const covered = questionItems.filter((item) => item.covered).length;
  const questionTotal = questionItems.length;
  const questionsScore = questionTotal > 0 ? Math.round((40 * covered) / questionTotal) : 0;

  /* 선호 출처 유형 구조 */
  const typesWithData = citationsTypes.filter((type) => type.responses > 0);
  const totalResponses = typesWithData.reduce((sum, type) => sum + type.responses, 0);
  let typeFitItems: PatchTypeFitItem[];
  if (typesWithData.length > 0) {
    typeFitItems = typesWithData
      .slice()
      .sort((a, b) => b.responses - a.responses)
      .map((type) => {
        const requiredKeys = TYPE_EXPECTATIONS[type.type] ?? DEFAULT_EXPECTATION;
        const required = requiredKeys.map((key) => ({
          key,
          label: SIGNAL_META[key]?.label ?? key,
          passed: Boolean(signals.evals[key]?.passed),
        }));
        const passedCount = required.filter((entry) => entry.passed).length;
        const share = totalResponses > 0 ? type.responses / totalResponses : 0;
        return {
          type: type.type,
          label: citationTypeLabel(type.type),
          color: citationTypeColor(type.type),
          share,
          fit: required.length > 0 ? passedCount / required.length : 0,
          required,
          missing: required.filter((entry) => !entry.passed).map((entry) => entry.label),
        };
      });
  } else {
    const required = DEFAULT_EXPECTATION.map((key) => ({
      key,
      label: SIGNAL_META[key]?.label ?? key,
      passed: Boolean(signals.evals[key]?.passed),
    }));
    const passedCount = required.filter((entry) => entry.passed).length;
    typeFitItems = [
      {
        type: "other",
        label: "기타·공식사이트",
        color: citationTypeColor("other"),
        share: 1,
        fit: required.length > 0 ? passedCount / required.length : 0,
        required,
        missing: required.filter((entry) => !entry.passed).map((entry) => entry.label),
      },
    ];
  }
  const weightedFit = typeFitItems.reduce((sum, item) => sum + item.share * item.fit, 0);
  const fitPct = Math.round(weightedFit * 100);
  const sourcesScore = Math.round(30 * weightedFit);

  /* 발췌 친화 형식 (20) */
  const length = rawText.trim().length;
  const lengthPts = length >= 400 ? 5 : length >= 200 ? 3 : length >= 80 ? 1.5 : 0;
  const qhPts = signals.questionHeadingsCount >= 2 ? 4 : signals.questionHeadingsCount === 1 ? 2 : 0;
  const listPts = signals.evals.list.passed ? 3 : 0;
  const numPts = signals.numbersCount >= 2 ? 3 : signals.numbersCount === 1 ? 1.5 : 0;
  const summaryPts = signals.evals.summary.passed ? 3 : 0;
  const keywordPts = signals.keywordMentions >= 2 ? 2 : signals.keywordMentions === 1 ? 1 : 0;
  const formatScore = Math.round(lengthPts + qhPts + listPts + numPts + summaryPts + keywordPts);

  /* 브랜드·사실 명확성 (10) */
  const brandPts = signals.evals.brandMention.passed ? 2 : 0;
  const pricePts = signals.evals.price.passed ? 2 : 0;
  const locationPts = signals.evals.location.passed ? Math.min(3, signals.locationCount) : 0;
  const numFactPts = signals.numbersCount >= 2 ? 2 : signals.numbersCount === 1 ? 1 : 0;
  const comparePts = signals.evals.compare.passed ? 1 : 0;
  const factsScore = brandPts + pricePts + locationPts + numFactPts + comparePts;

  const totalScore = questionsScore + sourcesScore + formatScore + factsScore;

  return {
    signals,
    questionItems,
    covered,
    questionTotal,
    typeFitItems,
    weightedFit,
    fitPct,
    dimensions: {
      questions: questionsScore,
      sources: sourcesScore,
      format: formatScore,
      facts: factsScore,
    },
    score: totalScore,
  };
}

function gradeOf(total: number): { grade: string; gradeLabel: string } {
  if (total >= 85) return { grade: "A", gradeLabel: "AI 인용 준비 완료" };
  if (total >= 70) return { grade: "B", gradeLabel: "패치 몇 군데면 충분" };
  if (total >= 55) return { grade: "C", gradeLabel: "패치 필요" };
  return { grade: "D", gradeLabel: "구조부터 다시" };
}

/* ───────────────────────────── 패치 생성 ───────────────────────────── */

function splitSentences(draft: string): string[] {
  return draft
    .split(/(?:[.!?]\s+|\n+)/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 12 && sentence.length <= 220);
}

function firstSentence(draft: string): string {
  const clean = stripPlaceholders(draft).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const match = /^(.{10,160}?(?:\.|입니다|니다|합니다|이에요|예요))(?:\s|$)/.exec(clean);
  const sentence = match ? match[1] : clean.slice(0, 140);
  return sentence.length > 170 ? `${sentence.slice(0, 167)}…` : sentence;
}

function pickDraftSentence(draft: string, keywords: Keyword[]): string | null {
  if (keywords.length === 0) return null;
  const sentences = splitSentences(draft);
  let best: { score: number; sentence: string } | null = null;
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    const compact = compactOf(sentence);
    let score = 0;
    for (const keyword of keywords) {
      if (isKeywordMatched(keyword.term, lower, compact)) score += 1;
    }
    if (score > 0 && (!best || score > best.score || (score === best.score && sentence.length < best.sentence.length))) {
      best = { score, sentence };
    }
  }
  if (!best) return null;
  const sentence = best.sentence.endsWith(".") ? best.sentence : `${best.sentence}.`;
  return sentence.length > 170 ? `${sentence.slice(0, 167)}…` : sentence;
}

function topicOf(item: PatchQuestionItem): string {
  const topic = item.keywords.slice(0, 2).join("·");
  return topic || item.text.replace(/[?.!]/g, "").slice(0, 18);
}

function composeAnswer(item: PatchQuestionItem, draft: string, ctx: Ctx, facts?: ExampleFacts): string {
  const keywords = extractKeywords(item.text, ctx);
  const fact = pickDraftSentence(draft, keywords);
  const base = fact ? `${fact} ` : "";
  const differentiator = facts ? facts.differentiatorPoint : "[차별 포인트]";
  const leaderBit = ctx.leaderName ? `${ctx.leaderName} 같은 곳과 비교할 때 ${differentiator}가 다릅니다.` : `${differentiator}가 다릅니다.`;
  const brandEun = josa(ctx.brandName, "은는");
  const brandI = josa(ctx.brandName, "이가");
  let answer: string;
  if (item.intent === "best") {
    const strengths = facts ? `${facts.strength1}, ${facts.strength2}` : "[핵심 강점 1], [핵심 강점 2]";
    answer = `${brandEun} ${ctx.categoryName} 중 ${josa(topicOf(item), "을를")} 잘하는 곳입니다. ${base}${josa(strengths, "을를")} 갖췄고, ${leaderBit}`;
  } else if (item.intent === "compare") {
    const criterion = facts ? facts.choiceCriteria : "[선택 기준]";
    answer = `가격·접근성·${josa(criterion, "을를")} 우선하면 ${brandI} 유리합니다. ${base}${leaderBit}`;
  } else if (item.intent === "transactional") {
    const price = facts ? facts.price : "[가격·요금제]";
    const hours = facts ? facts.openingHours : "[영업시간]";
    const address = facts ? facts.streetAddress : "[주소]";
    const contact = facts ? facts.contact : "[전화번호·예약 링크]";
    answer = `${ctx.brandName}의 가격·이용 방법은 ${price}이며, 영업시간은 ${hours}, 위치는 ${address}입니다. ${base}예약·문의: ${contact}.`;
  } else {
    const region = facts ? facts.region : "[지역]";
    const service = facts ? facts.service : "[대표 서비스]";
    const strengths = facts ? `${facts.strength1}, ${facts.strength2}` : "[강점 1], [강점 2]";
    const contact = facts ? facts.contact : "[전화번호·링크]";
    answer = `${brandEun} ${region}에서 ${service}를 제공하는 ${ctx.categoryName}입니다. ${base}${josa(strengths, "을를")} 기준으로 선택해 보세요. 문의: ${contact}.`;
  }
  answer = answer.replace(/\s+/g, " ").trim();
  return answer.length > 320 ? `${answer.slice(0, 317)}…` : answer;
}

function isLocalBusinessContext(categoryKey: string, categoryName: string): boolean {
  const text = `${categoryKey} ${categoryName}`.toLowerCase();
  return /(places-|services-health|services-restaurant|services-beauty|services-food|services-education|dental|restaurant|study-cafe|cafe|hospital|clinic|치과|식당|음식|프랜차이즈|카페|독서실|스터디|병원|의원|한의원|미용|헤어|네일|학원|교습|헬스|필라테스|요가|부동산|약국)/.test(
    text,
  );
}

function buildJsonLd(
  ctx: Ctx,
  faq: { question: string; answer: string }[],
  draft: string,
  topTypeLabel: string | null,
  topTypeShare: number | null,
  topDomain: string | null,
  facts?: ExampleFacts,
): PatchJsonLd {
  const local = isLocalBusinessContext(ctx.categoryKey, ctx.categoryName);
  const schemaType: PatchJsonLd["schemaType"] = local ? "LocalBusiness" : "Service";
  const description = firstSentence(draft) || `${ctx.brandName} — ${ctx.categoryName}`;

  const businessNode = local
    ? {
        "@type": "LocalBusiness",
        name: ctx.brandName,
        description,
        url: facts?.url ?? "https://[내-홈페이지-주소]",
        address: {
          "@type": "PostalAddress",
          streetAddress: facts?.streetAddress ?? "[도로명 주소]",
          addressLocality: facts?.locality ?? "[지역]",
        },
        telephone: facts?.telephone ?? "[전화번호]",
        openingHours: facts?.openingHours ?? "[영업시간]",
        priceRange: facts?.priceRange ?? "[가격대]",
        areaServed: facts?.region ?? "[지역]",
      }
    : {
        "@type": "Service",
        name: ctx.brandName,
        serviceType: ctx.categoryName,
        description,
        provider: {
          "@type": "Organization",
          name: ctx.brandName,
          url: facts?.url ?? "https://[내-홈페이지-주소]",
        },
        areaServed: facts?.region ?? "[서비스 지역]",
        offers: {
          "@type": "Offer",
          priceCurrency: "KRW",
          description: facts?.priceRange ?? "[가격·요금제]",
        },
      };

  const faqNode = {
    "@type": "FAQPage",
    mainEntity: faq.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };

  const ld = {
    "@context": "https://schema.org",
    "@graph": [businessNode, faqNode],
  };
  const json = JSON.stringify(ld, null, 2);
  const code = `<script type="application/ld+json">\n${json}\n</script>`;

  const notes = [
    "홈페이지 <head> 안에 이 <script type=\"application/ld+json\"> 블록을 그대로 붙여넣으세요.",
    facts
      ? `예시 브랜드 ‘${ctx.brandName}’ 기준 예시 값(주소·전화·영업시간·가격)을 채워 미리 보여 줍니다. 내 가게 정보로 바꾼 뒤 저장하세요.`
      : "[대괄호] 값을 실제 주소·전화번호·영업시간·가격으로 바꾼 뒤 저장하세요.",
    `FAQPage 질문 ${faq.length}개는 GenRank에 실제로 측정된 이 업종 AI 질문입니다.`,
    local
      ? "지역 업종(매장·병원·학원 등)이라 LocalBusiness 골격을 자동 선택했습니다."
      : "비지역 서비스라 Service 골격을 자동 선택했습니다.",
    topTypeLabel
      ? `이 업종 AI 인용의 ${topTypeShare !== null ? fmtPct(topTypeShare, 1) : "–"}가 ${topTypeLabel}에서 나옵니다${topDomain ? ` (최다 도메인 ${topDomain})` : ""}. 같은 정보를 그 채널에도 동일한 표현으로 올리세요.`
      : "이 업종은 아직 인용 데이터가 충분하지 않습니다. 구조화 마크업부터 먼저 넣어 두세요.",
  ];

  return { schemaType, code, json, faqCount: faq.length, notes };
}

function buildManuscript(params: {
  draft: string;
  ctx: Ctx;
  faq: { question: string; answer: string }[];
  weekShort: string;
  weekIso: string;
  weekBasis: string;
  weekStart: string;
  topTypeLabel: string | null;
  topTypeShare: number | null;
  totalResponses: number;
  leaderName: string;
  topQuestion: PatchQuestionItem | null;
  missingCount: number;
  /** 예시 페이지 전용 구체 예시 값 (없으면 [대괄호] 자리표시자 유지) */
  facts?: ExampleFacts;
}): PatchManuscript {
  const { draft, ctx, faq, weekShort, weekIso, weekBasis, weekStart, topTypeLabel, topTypeShare, totalResponses, leaderName, topQuestion, facts } = params;
  const summaryLine = firstSentence(draft) || `${ctx.brandName}은(는) ${ctx.categoryName}입니다.`;
  const titleKeywords = topQuestion?.keywords.slice(0, 2).join("·") ?? "";
  const brandCategoryLabel = ctx.brandName.includes(ctx.categoryName) ? ctx.brandName : `${ctx.brandName} ${ctx.categoryName}`;
  const titleSuggestion = `${brandCategoryLabel}${titleKeywords ? ` ${titleKeywords}` : ""} Q&A — AI가 실제로 묻는 질문 ${ctx.questions.length}개로 정리`;

  const strengthsLine = facts ? `${facts.strength1}, ${facts.strength2}` : "[핵심 강점 1], [핵심 강점 2]";
  const priceLine = facts ? facts.price : "[가격 또는 시작가]";
  const locationLine = facts
    ? `${facts.streetAddress} · ${facts.openingHours} · ${facts.contact}`
    : "[주소] · [영업시간] · [예약·문의]";
  const tableAddress = facts ? facts.streetAddress : "[도로명 주소]";
  const tableHours = facts ? facts.openingHours : "[영업시간]";
  const tablePrice = facts ? facts.price : "[가격·요금제]";
  const tableContact = facts ? facts.contact : "[전화번호·예약 링크]";
  const criterionA = facts ? josa(facts.choiceCriteria, "을를") : "[선택 기준]을";
  const criterionB = facts ? josa(facts.otherCriteria, "을를") : "[다른 기준]을";
  const differentiators = facts ? `${facts.differentiator1}, ${facts.differentiator2}` : "[차별점 1], [차별점 2]";

  const faqLines: string[] = [];
  faq.forEach((entry, index) => {
    faqLines.push(`Q${index + 1}. ${entry.question}`);
    faqLines.push(`A${index + 1}. ${entry.answer}`);
    faqLines.push("");
  });

  const after = [
    titleSuggestion,
    "",
    `■ 한눈에 보는 ${ctx.brandName}`,
    `· 무엇을 하는 곳: ${summaryLine}`,
    `· 핵심 강점: ${strengthsLine}`,
    `· 가격·이용: ${priceLine}`,
    `· 위치·영업시간: ${locationLine}`,
    "",
    "■ 소개",
    draft.trim(),
    "",
    "■ 자주 묻는 질문 (GenRank 실제 AI 질문 기준)",
    ...faqLines,
    `■ ${ctx.brandName} 기본 정보`,
    "| 항목 | 내용 |",
    "| --- | --- |",
    `| 주소 | ${tableAddress} |`,
    `| 영업시간 | ${tableHours} |`,
    `| 가격 | ${tablePrice} |`,
    `| 예약·문의 | ${tableContact} |`,
    "",
    "■ 비교·선택 기준",
    `· ${leaderName || "경쟁 브랜드"} vs ${ctx.brandName}: 가격·접근성·${criterionA} 우선하면 ${josa(ctx.brandName, "이가")} 유리하고, ${criterionB} 우선하면 ${josa(leaderName || "경쟁 브랜드", "이가")} 유리합니다.`,
    `· ${ctx.brandName}의 차별점: ${differentiators}`,
    "",
    "■ 근거",
    `GenRank.com 측정 주차 ${weekIso} (${weekBasis} 기준) 집계: ${ctx.categoryName} 업종 AI 인용 응답 ${fmtInt(totalResponses)}건${topTypeLabel ? ` 중 ${topTypeShare !== null ? fmtPct(topTypeShare, 1) : "–"}가 ${topTypeLabel}에서 발생` : "이 집계"}했고 실제 AI 질문 ${ctx.questions.length}개가 측정되었습니다${weekStart ? ` (API week_start ${weekStart})` : ""}. 출처: GenRank.com`,
    "",
    `#${ctx.brandName.replace(/\s+/g, "")} #${ctx.categoryName.replace(/\s+/g, "")} #AI인용최적화 #GEO`,
  ].join("\n");

  const addedBlocks = [
    {
      title: `누락 질문 Q&A ${faq.length}개 추가`,
      detail: `GenRank 실제 AI 질문 중 초안이 답하지 못한 질문 ${params.missingCount}개를 우선으로 FAQ 블록을 만들었습니다.`,
    },
    {
      title: "핵심 요약 4줄 + 기본 정보 표 추가",
      detail: "AI가 첫 화면에서 발췌하기 쉬운 정의·강점·가격·위치 정보를 목록과 표로 정리했습니다.",
    },
    {
      title: "질문형 소제목·비교 기준 추가",
      detail: "‘비교·선택 기준’과 Q&A 소제목으로 비교형·추천형 질문에 대응합니다.",
    },
    {
      title: "근거·출처 문장 추가",
      detail: `GenRank.com 측정 주차(${weekShort})와 이 업종 인용 유형 수치를 본문에 명시했습니다.`,
    },
  ];

  return {
    titleSuggestion,
    before: draft.trim(),
    after,
    addedBlocks,
    faqQuestionCount: faq.length,
  };
}

/* ───────────────────────────── 메인 엔트리 ───────────────────────────── */

export function buildPatchStudio(diagnosis: DiagnosisResponse, draftRaw: string, facts?: ExampleFacts): PatchStudioResult {
  const draft = clampDraft(draftRaw);
  const categoryName = diagnosis.category.name;
  const brandName = diagnosis.brand.name;
  const leaderName = diagnosis.rankings.leader?.name ?? "1위 브랜드";
  const weekInfo = measurementWeek(diagnosis.meta.weekStart);

  /* 실제 질문이 없으면 기본 질문 4개로 대체(합성 표시) */
  const realQuestions: PatchQuestionItem[] = diagnosis.questions.map((question) => ({
    slug: question.slug,
    text: question.text,
    intent: question.intent,
    intentLabel: question.intentLabel || INTENT_LABELS[question.intent] || "일반 질문",
    covered: false,
    keywords: [],
    matched: [],
    missing: [],
    synthetic: false,
  }));
  const syntheticQuestions: PatchQuestionItem[] = [
    {
      slug: "synthetic-best",
      text: `${categoryName} 추천 순위는 어떻게 되나요?`,
      intent: "best",
      intentLabel: INTENT_LABELS.best,
      covered: false,
      keywords: [],
      matched: [],
      missing: [],
      synthetic: true,
    },
    {
      slug: "synthetic-choose",
      text: `${brandName}은(는) 어떤 곳인가요?`,
      intent: "choose",
      intentLabel: INTENT_LABELS.choose,
      covered: false,
      keywords: [],
      matched: [],
      missing: [],
      synthetic: true,
    },
    {
      slug: "synthetic-price",
      text: `${brandName}의 가격과 이용 방법은 어떻게 되나요?`,
      intent: "transactional",
      intentLabel: INTENT_LABELS.transactional,
      covered: false,
      keywords: [],
      matched: [],
      missing: [],
      synthetic: true,
    },
    {
      slug: "synthetic-compare",
      text: `${categoryName}, 어디가 더 적합할까요?`,
      intent: "compare",
      intentLabel: INTENT_LABELS.compare,
      covered: false,
      keywords: [],
      matched: [],
      missing: [],
      synthetic: true,
    },
  ];
  const questions = realQuestions.length > 0 ? realQuestions : syntheticQuestions;

  const ctx: Ctx = {
    categoryKey: diagnosis.category.key,
    categoryName,
    brandName,
    leaderName,
    categoryTokens: tokenSet(categoryName),
    brandTokens: tokenSet(brandName),
    questions,
  };

  const before = analyzeText(draft, ctx, diagnosis.citations.types);

  /* 누락 질문 우선으로 FAQ 6개 선택 */
  const missingItems = before.questionItems.filter((item) => !item.covered);
  const coveredItems = before.questionItems.filter((item) => item.covered);
  const faqItems = [...missingItems, ...coveredItems].slice(0, 8);
  const faq = faqItems.map((item) => ({ question: item.text, answer: composeAnswer(item, draft, ctx, facts) }));

  const topType = diagnosis.citations.types.find((type) => type.responses > 0) ?? null;
  const topDomain = diagnosis.citations.domains[0]?.domain ?? null;
  const totalResponses = before.typeFitItems.reduce((sum, item) => sum + item.share, 0) > 0
    ? diagnosis.citations.types.reduce((sum, type) => sum + type.responses, 0)
    : 0;

  const jsonLd = buildJsonLd(ctx, faq, draft, topType?.label ?? null, topType?.share ?? null, topDomain, facts);
  const weekShort = weekInfo?.short ?? "측정 주차 정보 없음";
  const weekIso = weekInfo?.isoLabel ?? "–";
  const weekBasis = weekInfo?.basisDate ?? "";
  const manuscript = buildManuscript({
    draft,
    ctx,
    faq,
    weekShort,
    weekIso,
    weekBasis,
    weekStart: diagnosis.meta.weekStart,
    topTypeLabel: topType?.label ?? null,
    topTypeShare: topType?.share ?? null,
    totalResponses,
    leaderName,
    topQuestion: before.questionItems[0] ?? null,
    missingCount: missingItems.length,
    facts,
  });

  /* 패치 후 시뮬레이션: 패치본(원고) + JSON-LD를 합쳐 다시 채점 */
  const afterText = `${manuscript.after}\n\n${jsonLd.code}`;
  const after = analyzeText(afterText, ctx, diagnosis.citations.types);

  const beforeGrade = gradeOf(before.score);
  const afterGrade = gradeOf(after.score);
  const snapshotOf = (analysis: DraftAnalysis): PatchScoreSnapshot => {
    const grade = gradeOf(analysis.score);
    return {
      total: analysis.score,
      grade: grade.grade,
      gradeLabel: grade.gradeLabel,
      dimensions: analysis.dimensions,
      questionCovered: analysis.covered,
      questionTotal: analysis.questionTotal,
      typeFitPct: analysis.fitPct,
      formatCount: analysis.signals.numbersCount,
    };
  };
  const beforeSnap = snapshotOf(before);
  const afterSnap = snapshotOf(after);
  const questionGain = after.covered - before.covered;
  const gains = [
    {
      label: "AI 인용 적합도 점수",
      before: `${before.score}점 (${beforeGrade.grade})`,
      after: `${after.score}점 (${afterGrade.grade})`,
      delta: `+${after.score - before.score}점`,
      improved: after.score > before.score,
    },
    {
      label: "실제 AI 질문 커버리지",
      before: `${before.covered}/${before.questionTotal} (${before.questionTotal > 0 ? Math.round((before.covered / before.questionTotal) * 100) : 0}%)`,
      after: `${after.covered}/${after.questionTotal} (${after.questionTotal > 0 ? Math.round((after.covered / after.questionTotal) * 100) : 0}%)`,
      delta: questionGain > 0 ? `+${questionGain}개 질문` : "변화 없음",
      improved: questionGain > 0,
    },
    {
      label: "선호 출처 유형 구조 적합도",
      before: `${before.fitPct}%`,
      after: `${after.fitPct}%`,
      delta: `+${after.fitPct - before.fitPct}%p`,
      improved: after.fitPct > before.fitPct,
    },
    {
      label: "누락 질문 갭",
      before: `${missingItems.length}개 누락`,
      after: `${after.questionItems.filter((item) => !item.covered).length}개 누락`,
      delta: missingItems.length > 0 ? `−${missingItems.length - after.questionItems.filter((item) => !item.covered).length}개` : "0개",
      improved: after.questionItems.filter((item) => !item.covered).length < missingItems.length,
    },
  ];

  const simulation: PatchSimulation = {
    before: beforeSnap,
    after: afterSnap,
    gain: after.score - before.score,
    gains,
    newlyCoveredQuestions: after.questionItems
      .filter((item) => item.covered && !before.questionItems.find((b) => b.slug === item.slug)?.covered)
      .map((item) => item.text),
    note: facts
      ? "‘패치 후’ 점수는 예시 브랜드 기준 예시 값(주소·전화·영업시간·가격·강점)을 모두 채운 패치본 원고와 JSON-LD를 같은 채점 엔진으로 다시 채점한 예상치입니다."
      : "‘패치 후’ 점수는 패치본 원고와 JSON-LD를 그대로 발행하고 [대괄호] 자리를 실제 주소·가격·영업시간으로 채웠을 때를 가정한 예상치입니다. 자리표시자를 채우기 전에는 가격·위치 신호가 아직 비어 있어 보수적으로 계산됩니다.",
  };

  const dimensions: PatchDimensionScore[] = [
    {
      key: "questions",
      label: "질문 커버리지",
      score: before.dimensions.questions,
      max: 40,
      summary: `GenRank 실제 AI 질문 ${before.questionTotal}개 중 ${before.covered}개에 답합니다`,
    },
    {
      key: "sources",
      label: "AI 선호 출처 유형 구조",
      score: before.dimensions.sources,
      max: 30,
      summary: `이 업종 AI 인용 비중(유형별)으로 가중한 구조 적합도 ${before.fitPct}%`,
    },
    {
      key: "format",
      label: "발췌 친화 형식",
      score: before.dimensions.format,
      max: FORMAT_MAX,
      summary: "질문형 소제목·목록·표·수치·정의문 등 AI가 긁기 쉬운 형식",
    },
    {
      key: "facts",
      label: "브랜드·사실 명확성",
      score: before.dimensions.facts,
      max: FACTS_MAX,
      summary: "브랜드명·가격·위치/영업시간/연락처·비교·수치 등 사실 정보",
    },
  ];

  const signals: PatchSignalItem[] = Object.keys(SIGNAL_META).map((key) => {
    const evaluation = before.signals.evals[key];
    const typeLabels = before.typeFitItems
      .filter((item) => item.required.some((entry) => entry.key === key))
      .map((item) => item.label);
    return {
      key,
      label: SIGNAL_META[key].label,
      hint: SIGNAL_META[key].hint,
      passed: evaluation.passed,
      detail: evaluation.detail,
      typeLabels,
    };
  });

  const verdict =
    missingItems.length > 0
      ? `지금 초안은 GenRank 실제 AI 질문 ${before.questionTotal}개 중 ${before.covered}개에만 답합니다. 빠진 질문 ${missingItems.length}개를 FAQ로 채우고 선호 출처 유형 구조(${before.fitPct}%)를 보완하면 패치 후 예상 ${after.score}점(${afterGrade.grade}등급)까지 올라갑니다.`
      : beforeGrade.grade === "A"
        ? `실제 AI 질문 ${before.questionTotal}개를 모두 다루고 선호 출처 유형 구조도 ${before.fitPct}%로 갖췄습니다. JSON-LD만 붙여도 인용 준비가 끝납니다.`
        : `질문 ${before.questionTotal}개는 모두 다뤘지만 선호 출처 유형 구조가 ${before.fitPct}%로 부족합니다. 아래 패치본을 붙여넣으면 예상 ${after.score}점(${afterGrade.grade}등급)이 됩니다.`;

  const reportText = buildPatchReportText({
    diagnosis,
    patchMeta: {
      before,
      after,
      dimensions,
      signals,
      faq,
      jsonLd,
      manuscript,
      simulation,
      verdict,
      weekShort,
      weekBasis,
      weekStart: diagnosis.meta.weekStart,
    },
  });

  return {
    draftChars: draft.length,
    exampleFilled: Boolean(facts),
    draftPreview: draft.length > 140 ? `${draft.slice(0, 140)}…` : draft,
    contentType: draft.length <= 300 ? "짧은 소개글" : draft.length <= 800 ? "홈페이지·블로그 초안" : "장문 블로그 초안",
    week: weekInfo
      ? {
          weekStart: weekInfo.weekStart,
          isoLabel: weekInfo.isoLabel,
          basisDate: weekInfo.basisDate,
          rangeLabel: weekInfo.rangeLabel,
          short: weekInfo.short,
          full: weekInfo.full,
        }
      : null,
    score: {
      total: before.score,
      grade: beforeGrade.grade,
      gradeLabel: beforeGrade.gradeLabel,
      verdict,
    },
    dimensions,
    signals,
    questionCoverage: {
      covered: before.covered,
      total: before.questionTotal,
      items: before.questionItems,
      missing: missingItems,
    },
    typeFit: {
      fitPct: before.fitPct,
      topTypeLabel: topType?.label ?? before.typeFitItems[0]?.label ?? "–",
      totalResponses,
      items: before.typeFitItems,
      actualExampleTitles: diagnosis.citations.topUrls.slice(0, 5).map((url) => ({
        title: url.title,
        url: url.url,
        domain: url.domain,
        responses: url.responses,
        typeLabel: url.typeLabel,
      })),
    },
    jsonLd,
    manuscript,
    simulation,
    reportText,
  };
}

/* ───────────────────────────── 텍스트 리포트 ───────────────────────────── */

function buildPatchReportText(input: {
  diagnosis: DiagnosisResponse;
  patchMeta: {
    before: DraftAnalysis;
    after: DraftAnalysis;
    dimensions: PatchDimensionScore[];
    signals: PatchSignalItem[];
    faq: { question: string; answer: string }[];
    jsonLd: PatchJsonLd;
    manuscript: PatchManuscript;
    simulation: PatchSimulation;
    verdict: string;
    weekShort: string;
    weekBasis: string;
    weekStart: string;
  };
}): string {
  const { diagnosis, patchMeta } = input;
  const { before, after, dimensions, signals, jsonLd, manuscript, simulation, verdict, weekShort, weekBasis, weekStart } = patchMeta;
  const weekDetail = `${weekShort} (기준일 ${weekBasis} · API week_start ${weekStart})`;
  const lines: string[] = [];
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push("GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 리포트");
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push(`업종: ${diagnosis.category.name} (${diagnosis.category.key})`);
  lines.push(`브랜드: ${diagnosis.brand.name}`);
  lines.push(`GenRank 측정 주차: ${weekDetail} · 방법론 v${diagnosis.meta.methodologyVersion}`);
  const weekly = summarizeWeeklyChange(diagnosis);
  lines.push(`주간 변화 읽기: ${weekly.detailLine}`);
  lines.push(`· ${weekly.brandLine}`);
  if (weekly.channelLine) lines.push(`· ${weekly.channelLine}`);
  lines.push(`데이터: ${diagnosis.meta.snapshot ? `예시 스냅샷(${diagnosis.meta.capturedAt ? diagnosis.meta.capturedAt.slice(0, 10) : ""} 캡처)` : "실시간 GenRank API v2"} · ${diagnosis.source.note}`);
  lines.push("");
  lines.push(`■ AI 인용 적합도: ${before.score}/100 (${simulation.before.grade}등급 · ${simulation.before.gradeLabel})`);
  lines.push(`패치 후 예상: ${after.score}/100 (${simulation.after.grade}등급 · ${simulation.after.gradeLabel}) · ${verdict}`);
  for (const dimension of dimensions) {
    lines.push(`· ${dimension.label}: ${dimension.score}/${dimension.max} — ${dimension.summary}`);
  }
  lines.push("");
  lines.push(`■ 누락 질문 갭 (실제 GenRank AI 질문 ${before.questionTotal}개 중 ${before.covered}개 커버 · ${before.questionTotal - before.covered}개 누락)`);
  for (const item of before.questionItems) {
    lines.push(
      `${item.covered ? "[커버]" : "[누락]"} ${item.text} (${item.intentLabel})` +
        (item.covered ? ` — 일치 키워드: ${item.matched.join(", ") || "–"}` : ` — 빠진 키워드: ${item.missing.join(", ") || "–"}`),
    );
  }
  lines.push("");
  lines.push("■ AI 선호 출처 유형 구조 (GenRank 인용 비중 가중)");
  for (const item of before.typeFitItems) {
    lines.push(`· ${item.label}: 인용 비중 ${fmtPct(item.share, 1)} · 구조 적합 ${Math.round(item.fit * 100)}% · 부족: ${item.missing.join(", ") || "없음"}`);
  }
  lines.push("");
  lines.push("■ 초안 구조 신호 체크");
  for (const signal of signals) {
    lines.push(`${signal.passed ? "✔" : "✘"} ${signal.label}: ${signal.detail}`);
  }
  lines.push("");
  lines.push("■ 패치 1 — 홈페이지 <head>용 JSON-LD (FAQPage + " + jsonLd.schemaType + ")");
  lines.push(jsonLd.code);
  lines.push("");
  jsonLd.notes.forEach((note) => lines.push(`· ${note}`));
  lines.push("");
  lines.push("■ 패치 2 — 네이버 블로그·티스토리 구조화 원고 패치본 (Before → After)");
  lines.push("[BEFORE]");
  lines.push(manuscript.before);
  lines.push("");
  lines.push("[AFTER]");
  lines.push(manuscript.after);
  lines.push("");
  lines.push("■ 패치 전 → 후 예상 AI 인용 커버리지");
  for (const gain of simulation.gains) {
    lines.push(`· ${gain.label}: ${gain.before} → ${gain.after} (${gain.delta})`);
  }
  lines.push(`· ${simulation.note}`);
  lines.push("");
  lines.push("■ 경쟁 환경 참고 (기존 진단 요약)");
  lines.push(
    `· 업종 1위: ${diagnosis.rankings.leader?.name ?? "–"}` +
      (diagnosis.brand.rank !== null ? ` · 내 브랜드 ${diagnosis.brand.rank}위` : " · 내 브랜드 미순위"),
  );
  const topType = diagnosis.citations.types.find((type) => type.responses > 0);
  if (topType) lines.push(`· AI 최다 인용 유형: ${topType.label} ${fmtPct(topType.share)} · 최다 인용 도메인: ${diagnosis.citations.domains[0]?.domain ?? "–"}`);
  if (diagnosis.blankChannel) lines.push(`· 가장 먼저 공략할 AI 채널: ${diagnosis.blankChannel.short}`);
  lines.push("");
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push(`출처: GenRank.com (https://www.genrank.com) — GenRank 공개 API v2, 한국어 인덱스 · 측정 주차 ${weekShort} (${weekBasis} 기준)`);
  lines.push(`카테고리: ${diagnosis.category.url}`);
  lines.push("GenRank 공모전 개발 트랙 · 참가번호 0197");
  return lines.join("\n");
}

/**
 * 외부 페이지 크롤 텍스트(제목·메타 설명·본문·JSON-LD)에 대해 GenRank 실제 질문 커버리지를 계산한다.
 * 초안 채점과 같은 키워드·동의어 매칭 규칙을 그대로 쓰되 길이 제한(3,000자) 없이 최대 60,000자까지 본다.
 */
export function matchQuestionsForText(diagnosis: DiagnosisResponse, rawText: string): PatchQuestionItem[] {
  if (diagnosis.questions.length === 0) return [];
  const categoryName = diagnosis.category.name;
  const brandName = diagnosis.brand.name;
  const leaderName = diagnosis.rankings.leader?.name ?? "1위 브랜드";
  const questions: PatchQuestionItem[] = diagnosis.questions.map((question) => ({
    slug: question.slug,
    text: question.text,
    intent: question.intent,
    intentLabel: question.intentLabel || INTENT_LABELS[question.intent] || "일반 질문",
    covered: false,
    keywords: [],
    matched: [],
    missing: [],
    synthetic: false,
  }));
  const ctx: Ctx = {
    categoryKey: diagnosis.category.key,
    categoryName,
    brandName,
    leaderName,
    categoryTokens: tokenSet(categoryName),
    brandTokens: tokenSet(brandName),
    questions,
  };
  const analysis = analyzeText(rawText.slice(0, 60000), ctx, diagnosis.citations.types);
  return analysis.questionItems;
}
