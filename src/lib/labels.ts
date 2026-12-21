export type ChannelMeta = {
  key: string;
  short: string;
  detail: string;
  color: string;
  badgeClass: string;
};

/**
 * GenRank 의 HTTP 응답 모델 이름(영문)을 서비스 화면용 한국어 채널명으로 바꾼다.
 * model_id 접두사/키워드로 판별하므로 패널 구성이 바뀌어도 새 모델은 apiName 그대로 노출된다.
 */
export function channelMeta(modelId: string, apiName?: string): ChannelMeta {
  const id = modelId.toLowerCase();
  if (id.startsWith("openai/")) {
    return {
      key: "chatgpt",
      short: "ChatGPT",
      detail: apiName ?? "OpenAI",
      color: "#10a37f",
      badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    };
  }
  if (id.includes("naver-ai-overview")) {
    return {
      key: "naver-briefing",
      short: "네이버 AI 브리핑",
      detail: apiName ?? "Naver",
      color: "#03c75a",
      badgeClass: "bg-green-50 text-green-700 ring-green-200",
    };
  }
  if (id.includes("naver-ai-mode")) {
    return {
      key: "naver-tab",
      short: "네이버 AI탭",
      detail: apiName ?? "Naver",
      color: "#0ea5e9",
      badgeClass: "bg-teal-50 text-teal-700 ring-teal-200",
    };
  }
  if (id.startsWith("anthropic/")) {
    return {
      key: "claude",
      short: "Claude",
      detail: apiName ?? "Anthropic",
      color: "#d97757",
      badgeClass: "bg-orange-50 text-orange-700 ring-orange-200",
    };
  }
  if (id.startsWith("google/gemini")) {
    return {
      key: "gemini",
      short: "Gemini",
      detail: apiName ?? "Google",
      color: "#4285f4",
      badgeClass: "bg-blue-50 text-blue-700 ring-blue-200",
    };
  }
  if (id.includes("google-ai-overview")) {
    return {
      key: "google-aio",
      short: "구글 AI 개요",
      detail: apiName ?? "Google",
      color: "#ea4335",
      badgeClass: "bg-red-50 text-red-700 ring-red-200",
    };
  }
  return {
    key: modelId,
    short: apiName ?? modelId,
    detail: modelId,
    color: "#6366f1",
    badgeClass: "bg-orange-50 text-orange-700 ring-orange-200",
  };
}

export const CITATION_TYPE_LABELS: Record<string, string> = {
  portal: "포털·블로그",
  social: "SNS",
  community: "커뮤니티",
  directory: "디렉터리·지도",
  shopping: "쇼핑",
  media: "언론·미디어",
  reference: "레퍼런스",
  public: "공공기관·공식",
  other: "기타·공식사이트",
};

export const CITATION_TYPE_DESC: Record<string, string> = {
  portal: "네이버 블로그·포털 뉴스 등 포털 계열",
  social: "SNS 게시물·프로필",
  community: "카페·커뮤니티 글",
  directory: "지도·플레이스·업체 디렉터리",
  shopping: "쇼핑몰·상품 페이지",
  media: "언론사·미디어 기사",
  reference: "백과·위키·데이터 레퍼런스",
  public: "공공기관·공식 기관 페이지",
  other: "기타·자사/공식 사이트",
};

export const CITATION_TYPE_COLORS: Record<string, string> = {
  portal: "#10b981",
  social: "#8b5cf6",
  community: "#f59e0b",
  directory: "#3b82f6",
  shopping: "#ec4899",
  media: "#f97316",
  reference: "#14b8a6",
  public: "#6366f1",
  other: "#94a3b8",
};

export const CITATION_TYPE_ORDER = [
  "portal",
  "social",
  "community",
  "directory",
  "shopping",
  "media",
  "reference",
  "public",
  "other",
];

export function citationTypeLabel(type: string): string {
  return CITATION_TYPE_LABELS[type] ?? type;
}

export function citationTypeColor(type: string): string {
  return CITATION_TYPE_COLORS[type] ?? "#94a3b8";
}

export const INTENT_LABELS: Record<string, string> = {
  best: "추천·순위형",
  compare: "비교형",
  choose: "선택형",
  transactional: "예약·거래형",
};

export const LEVEL_LABELS: Record<number, string> = {
  1: "대분류",
  2: "중분류",
  3: "소분류",
};

export type ChannelStatus = "blind" | "weak" | "contested" | "strong";

export const CHANNEL_STATUS_META: Record<
  ChannelStatus,
  { label: string; badgeClass: string; barClass: string; hint: string }
> = {
  blind: {
    label: "사각지대",
    badgeClass: "bg-rose-50 text-rose-700 ring-rose-200",
    barClass: "bg-rose-500",
    hint: "이 채널의 AI 답변에 내 브랜드가 한 번도 언급되지 않았습니다.",
  },
  weak: {
    label: "열세",
    badgeClass: "bg-amber-50 text-amber-700 ring-amber-200",
    barClass: "bg-amber-500",
    hint: "1위 대비 점유율이 50% 미만입니다.",
  },
  contested: {
    label: "경쟁 중",
    badgeClass: "bg-teal-50 text-teal-700 ring-teal-200",
    barClass: "bg-teal-500",
    hint: "1위 대비 점유율이 50% 이상이지만 아직 1위를 넘지 못했습니다.",
  },
  strong: {
    label: "강세",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    barClass: "bg-emerald-500",
    hint: "이 채널에서 1위와 같거나 더 많이 언급됩니다.",
  },
};

export function fmtInt(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "–";
  const sign = n < 0 ? "-" : "";
  const v = Math.round(Math.abs(n));
  return sign + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function fmtScore(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "–";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function fmtPct(ratio: number | null | undefined, digits = 0): string {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) return "–";
  return `${(ratio * 100).toFixed(digits)}%`;
}

export function fmtDateKo(iso: string | null | undefined): string {
  if (!iso) return "–";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export type RecommendationKind = "blind" | "gap" | "defend";

/**
 * 추천 채널의 성격에 따라 화면 문구를 바꾼다.
 * - blind: 내 브랜드 언급 0건인 채널이 있을 때 (빈틈 AI 채널)
 * - gap: 모든 채널에 언급이 있지만 1위와 격차가 가장 큰 채널
 * - defend: 모든 채널에서 이미 1위거나 앞서 있어 방어가 필요한 채널
 */
export function recommendationLabels(kind: RecommendationKind): {
  pill: string;
  statLabel: string;
  cardBadge: string;
  actionTag: string;
} {
  switch (kind) {
    case "gap":
      return {
        pill: "가장 먼저 공략할 격차 채널",
        statLabel: "1위 격차 최대 공략 채널",
        cardBadge: "격차 최대 · 우선 공략",
        actionTag: "격차 채널 공략",
      };
    case "defend":
      return {
        pill: "방어가 필요한 채널",
        statLabel: "방어·유지 채널",
        cardBadge: "방어 채널 · 1위 유지",
        actionTag: "방어 채널 최신화",
      };
    default:
      return {
        pill: "가장 먼저 공략할 빈틈 AI 채널",
        statLabel: "가장 먼저 공략할 빈틈 AI 채널",
        cardBadge: "빈틈 채널 추천",
        actionTag: "빈틈 AI 채널 선점",
      };
  }
}
