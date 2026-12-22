/**
 * 「AI 거품 판독기」 데이터 계층 (서버 전용).
 * - AI 순위: GenRank.com API v2 `/categories/{key}/rankings` (language=ko, 주간 인덱스)
 * - 대중 조회수: Wikimedia Pageviews API `/metrics/pageviews/per-article/ko.wikipedia/all-access/user/.../daily/...`
 *   (봇 제외 user 트래픽, 최근 30일 합계)
 * - 두 API 모두 서버에서만 호출하며, 실패·지연 시 같은 날 생성된 스냅샷으로 폴백한다.
 * - GenRank API 키(GENRANK_API_KEY)는 process.env 에서만 읽고 클라이언트로 내려보내지 않는다.
 */
import snapshotJson from "@/data/bubble-snapshot.json";
import { genrankGet } from "./genrank";
import { ratioKo } from "./bubble-format";
import { measurementWeek, type MeasurementWeek } from "./week";

export const WIKI_USER_AGENT =
  "GenRankBubbleDetector/1.0 (https://genrank-geo-rx.vercel.app; contact: taehwan2450@gmail.com)";
export const WIKI_API_BASE = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ko.wikipedia/all-access/user";
export const BUBBLE_SITE = "https://genrank-geo-rx.vercel.app";

export type WikiDay = { date: string; views: number };

export interface WikiStats {
  title: string;
  url: string;
  totalViews: number;
  days: WikiDay[];
  available: boolean;
  source: "live" | "snapshot";
  snapshotAsOf: string;
}

export interface ChannelStat {
  trials: number;
  mentions: number;
}

export interface QuestionSummary {
  slug: string;
  text: string;
  inclusion: number;
  meanRank: number;
  models: Record<string, { trials: number; mentions: number }>;
}

export interface TrendPoint {
  week_start: string;
  rank: number;
  total: number;
}

export interface EntityOverview {
  catMentions4w: number | null;
  catQuestions: number | null;
  catRankInGenrank: number | null;
  catTotal: number | null;
  channels: Record<string, ChannelStat>;
  questions: QuestionSummary[];
  trend: TrendPoint[];
}

export type Verdict = "bubble" | "gem" | "fair" | "excluded";

export interface BubbleRow {
  id: string;
  slug: string;
  name: string;
  aiRank: number;
  previousRank: number | null;
  score: number;
  wiki: WikiStats | null;
  publicRank: number | null;
  /** publicRank - aiRank. +면 AI가 과대 추천(거품), -면 AI가 놓친 보석. */
  gap: number | null;
  verdict: Verdict;
  overview: EntityOverview | null;
  genrankUrl: string;
  shareUrl: string;
  ogUrl: string;
}

export interface BubbleCategoryInfo {
  key: string;
  name: string;
  blurb: string;
  nameEn: string | null;
  questionCount: number | null;
  brandCount: number | null;
  genrankUrl: string;
}

export interface BubbleBoard {
  category: BubbleCategoryInfo;
  rows: BubbleRow[];
  bubble: BubbleRow | null;
  gem: BubbleRow | null;
  mappedCount: number;
  excludedCount: number;
  maxAbsGap: number;
  week: MeasurementWeek | null;
  weekStart: string;
  wikiFrom: string;
  wikiTo: string;
  wikiFallbackCount: number;
  genrankLive: boolean;
  snapshotAsOf: string;
  categories: { key: string; name: string }[];
  models: { key: string; name: string; provider: string; weight: number }[];
  generatedAt: string;
}

interface SnapWiki {
  title: string;
  url: string;
  available: boolean;
  totalViews: number;
  days: WikiDay[];
}
interface SnapEntity {
  id: string;
  slug: string;
  name: string;
  aiRank: number;
  score: number;
  previousRank: number | null;
  wiki: SnapWiki | null;
  overview: EntityOverview | null;
}
interface SnapCategory {
  key: string;
  name: string;
  blurb: string;
  nameEn: string | null;
  questionCount: number | null;
  brandCount: number | null;
  genrankUrl: string;
  entities: SnapEntity[];
}
interface Snapshot {
  generatedAt: string;
  weekStart: string;
  wikiWindow: { from: string; to: string; days: number };
  wikiSource: string;
  genrankSource: string;
  models: { id: string; key: string; name: string; provider: string; weight: number }[];
  categories: SnapCategory[];
}

const SNAP_RAW = snapshotJson as unknown as Snapshot;

/** 첫 화면 업종 순서: 거품·보석 대비가 가장 선명한 트로트를 기본으로 둔다. */
const TAB_ORDER = [
  "content-music-trot",
  "content-music-kpop",
  "content-tv-kdramas",
  "content-film-korean",
  "places-travel-mountains",
  "digital-crypto",
  "orgs-companies",
  "content-books-fiction",
];
const ORDERED_CATS = [...SNAP_RAW.categories].sort((a, b) => {
  const ia = TAB_ORDER.indexOf(a.key);
  const ib = TAB_ORDER.indexOf(b.key);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
});
const SNAP: Snapshot = { ...SNAP_RAW, categories: ORDERED_CATS };

export const CATEGORY_KEYS = SNAP.categories.map((c) => c.key);
export const DEFAULT_CATEGORY = CATEGORY_KEYS[0];
export const CATEGORY_TABS = SNAP.categories.map((c) => ({ key: c.key, name: c.name }));
export const MODELS = SNAP.models.map((m) => ({ key: m.key, name: m.name, provider: m.provider, weight: m.weight }));
export const SNAPSHOT_META = {
  generatedAt: SNAP.generatedAt,
  weekStart: SNAP.weekStart,
  wikiFrom: SNAP.wikiWindow.from,
  wikiTo: SNAP.wikiWindow.to,
};

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Wikimedia 일별 조회수는 UTC 날짜 단위로 집계되고 하루가 끝나야 확정된다.
 * 그래서 요청 범위는 (UTC 오늘 - 1일)까지 31일을 요청한 뒤, 응답에서 마지막 30일만 사용한다.
 */
export function currentWikiWindow(now: Date = new Date()): {
  from: string;
  to: string;
  fromParam: string;
  toParam: string;
  days: number;
} {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  const start = new Date(end.getTime() - 30 * 86400000);
  const from = ymd(start);
  const to = ymd(end);
  return { from, to, fromParam: from.replace(/-/g, "") + "00", toParam: to.replace(/-/g, "") + "00", days: 30 };
}

type WikiLive = { ok: boolean; days: WikiDay[]; total: number };

const wikiCache = new Map<string, { expires: number; data: WikiLive }>();
const wikiInflight = new Map<string, Promise<WikiLive>>();
const WIKI_TTL_MS = 6 * 60 * 60 * 1000;

async function fetchWikiLive(title: string, win: ReturnType<typeof currentWikiWindow>): Promise<WikiLive> {
  const key = `${title}|${win.from}|${win.to}`;
  const now = Date.now();
  const hit = wikiCache.get(key);
  if (hit && hit.expires > now) return hit.data;
  const pending = wikiInflight.get(key);
  if (pending) return pending;

  const url = `${WIKI_API_BASE}/${encodeURIComponent(title)}/daily/${win.fromParam}/${win.toParam}`;
  const promise = (async (): Promise<WikiLive> => {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": WIKI_USER_AGENT, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(2600),
      });
      if (res.status === 200) {
        const body = (await res.json()) as { items?: { timestamp: string; views: number }[] };
        const items = body.items ?? [];
        if (items.length > 0) {
          let days = items.map((it) => ({
            date: `${it.timestamp.slice(0, 4)}-${it.timestamp.slice(4, 6)}-${it.timestamp.slice(6, 8)}`,
            views: it.views,
          }));
          if (days.length > 30) days = days.slice(-30);
          const data: WikiLive = { ok: true, days, total: days.reduce((a, b) => a + b.views, 0) };
          wikiCache.set(key, { expires: Date.now() + WIKI_TTL_MS, data });
          return data;
        }
      }
      const data: WikiLive = { ok: false, days: [], total: 0 };
      wikiCache.set(key, { expires: Date.now() + 5 * 60 * 1000, data });
      return data;
    } catch {
      return { ok: false, days: [], total: 0 };
    }
  })().finally(() => wikiInflight.delete(key));

  wikiInflight.set(key, promise);
  return promise;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

function wikiFromSnapshot(s: SnapWiki | null, asOf: string): WikiStats | null {
  if (!s) return null;
  return {
    title: s.title,
    url: s.url,
    totalViews: s.totalViews,
    days: s.days,
    available: s.available,
    source: "snapshot",
    snapshotAsOf: asOf,
  };
}

function verdictOf(gap: number | null): Verdict {
  if (gap === null) return "excluded";
  if (gap >= 2) return "bubble";
  if (gap <= -2) return "gem";
  return "fair";
}

function attachRanks(rows: BubbleRow[]): { rows: BubbleRow[]; maxAbsGap: number } {
  const mapped = rows.filter((r) => r.wiki !== null);
  const ordered = [...mapped].sort((a, b) => {
    if (b.wiki!.totalViews !== a.wiki!.totalViews) return b.wiki!.totalViews - a.wiki!.totalViews;
    return a.aiRank - b.aiRank;
  });
  const rankBySlug = new Map<string, number>();
  ordered.forEach((r, i) => rankBySlug.set(r.slug, i + 1));
  let maxAbsGap = 1;
  for (const r of rows) {
    if (r.wiki === null) {
      r.publicRank = null;
      r.gap = null;
      r.verdict = "excluded";
      continue;
    }
    const pr = rankBySlug.get(r.slug) ?? null;
    r.publicRank = pr;
    r.gap = pr === null ? null : pr - r.aiRank;
    r.verdict = verdictOf(r.gap);
    if (r.gap !== null) maxAbsGap = Math.max(maxAbsGap, Math.abs(r.gap));
  }
  return { rows, maxAbsGap };
}

function makeShareRow(
  e: { id: string; slug: string; name: string; aiRank: number; previousRank: number | null; score: number; wiki: WikiStats | null; overview: EntityOverview | null },
  catKey: string,
): BubbleRow {
  const sharePath = `/bubble/${catKey}/${encodeURIComponent(e.slug)}`;
  return {
    ...e,
    publicRank: null,
    gap: null,
    verdict: "excluded",
    genrankUrl: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(e.slug)}`,
    shareUrl: sharePath,
    ogUrl: `/api/og?layout=bubble&cat=${encodeURIComponent(catKey)}&entity=${encodeURIComponent(e.name)}&ai=${e.aiRank}`,
  };
}

interface LiveRanking {
  week_start?: string;
  rankings?: { id: string; slug: string; name: string; rank: number; score: number; previous_rank: number | null }[];
}

/**
 * 업종 하나의 판독 보드 계산.
 * - GenRank 순위: 실시간 호출(15분 캐시) → 실패 시 스냅샷 순위로 폴백
 * - 위키 조회수: 실시간 호출(6시간 캐시, 2.6초 타임아웃) → 실패한 항목만 스냅샷 폴백
 */
export async function getBubbleBoard(categoryKeyRaw: string | undefined | null): Promise<BubbleBoard | null> {
  const categoryKey =
    categoryKeyRaw && SNAP.categories.some((c) => c.key === categoryKeyRaw) ? categoryKeyRaw : DEFAULT_CATEGORY;
  const cat = SNAP.categories.find((c) => c.key === categoryKey);
  if (!cat) return null;

  const asOf = SNAP.generatedAt.slice(0, 10);
  const win = currentWikiWindow();

  // 1) GenRank 실시간(또는 스냅샷) AI 순위
  let rankings: { id: string; slug: string; name: string; rank: number; score: number; previousRank: number | null }[] | null = null;
  let weekStart = SNAP.weekStart;
  let genrankLive = false;
  if (process.env.BUBBLE_SNAPSHOT_ONLY !== "1") {
    try {
      const live = await genrankGet<LiveRanking>(`/categories/${encodeURIComponent(categoryKey)}/rankings`, { limit: 14 }, { ttlMs: 15 * 60 * 1000 });
      if (live?.rankings?.length) {
        rankings = live.rankings.slice(0, 14).map((r) => ({
          id: r.id,
          slug: r.slug,
          name: r.name,
          rank: r.rank,
          score: r.score,
          previousRank: r.previous_rank ?? null,
        }));
        if (live.week_start) weekStart = live.week_start;
        genrankLive = true;
      }
    } catch {
      rankings = null;
    }
  }
  const base = rankings
    ? rankings.map((r) => ({ ...r }))
    : cat.entities.map((e) => ({ id: e.id, slug: e.slug, name: e.name, rank: e.aiRank, score: e.score, previousRank: e.previousRank }));

  const snapBySlug = new Map(cat.entities.map((e) => [e.slug, e]));

  // 2) 위키 조회수: 실시간 시도 → 실패 시 스냅샷
  const wikiLiveEnabled = process.env.BUBBLE_WIKI_LIVE !== "0";
  let wikiFallbackCount = 0;

  const rows = await mapLimit(base, 4, async (r): Promise<BubbleRow> => {
    const s = snapBySlug.get(r.slug) || null;
    let wiki: WikiStats | null = null;
    if (s?.wiki) {
      let live: WikiLive = { ok: false, days: [], total: 0 };
      if (wikiLiveEnabled) live = await fetchWikiLive(s.wiki.title, win);
      if (live.ok) {
        wiki = {
          title: s.wiki.title,
          url: s.wiki.url,
          totalViews: live.total,
          days: live.days,
          available: true,
          source: "live",
          snapshotAsOf: asOf,
        };
      } else {
        wikiFallbackCount += 1;
        wiki = wikiFromSnapshot(s.wiki, asOf);
      }
    }
    const overview = s?.overview ?? null;
    const row = makeShareRow(
      {
        id: r.id,
        slug: r.slug,
        name: r.name,
        aiRank: r.rank,
        previousRank: r.previousRank ?? null,
        score: r.score,
        wiki,
        overview,
      },
      categoryKey,
    );
    return row;
  });

  const { rows: ranked, maxAbsGap } = attachRanks(rows);
  const week = measurementWeek(weekStart);

  // 3) 실제 데이터에 들어 있는 날짜 범위(첫날 ~ 마지막 날)를 보드 라벨로 확정
  const allDates = ranked.flatMap((r) => (r.wiki?.days ?? []).map((d) => d.date)).sort();
  const wikiFrom = allDates[0] ?? win.from;
  const wikiTo = allDates[allDates.length - 1] ?? win.to;

  // 4) 개별 OG 주소에 대중 순위·격차 반영
  for (const r of ranked) {
    r.ogUrl = bubbleOgPath({
      categoryName: cat.name,
      entity: r.name,
      aiRank: r.aiRank,
      publicRank: r.publicRank,
      views: r.wiki?.totalViews ?? null,
      gap: r.gap,
      weekShort: week?.isoLabel ?? "",
      wikiFrom,
      wikiTo,
    });
  }

  const withGap = ranked.filter((r) => r.gap !== null);
  const bubble = withGap.filter((r) => (r.gap as number) >= 1).sort((a, b) => (b.gap as number) - (a.gap as number) || a.aiRank - b.aiRank)[0] ?? null;
  const gem = withGap.filter((r) => (r.gap as number) <= -1).sort((a, b) => (a.gap as number) - (b.gap as number) || a.aiRank - b.aiRank)[0] ?? null;

  return {
    category: {
      key: cat.key,
      name: cat.name,
      blurb: cat.blurb,
      nameEn: cat.nameEn,
      questionCount: cat.questionCount,
      brandCount: cat.brandCount,
      genrankUrl: cat.genrankUrl,
    },
    rows: ranked,
    bubble,
    gem,
    mappedCount: ranked.filter((r) => r.wiki !== null).length,
    excludedCount: ranked.filter((r) => r.wiki === null).length,
    maxAbsGap,
    week,
    weekStart,
    wikiFrom,
    wikiTo,
    wikiFallbackCount,
    genrankLive,
    snapshotAsOf: asOf,
    categories: CATEGORY_TABS,
    models: MODELS,
    generatedAt: SNAP.generatedAt,
  };
}

export interface CrossItem {
  categoryKey: string;
  categoryName: string;
  slug: string;
  name: string;
  aiRank: number;
  publicRank: number;
  gap: number;
  totalViews: number;
  shareUrl: string;
}

/** 업종을 바꾸지 않아도 보이는 횡단 발견 — 8개 업종 스냅샷 전체에서 거품/보석 TOP 3. */
export function getCrossCategory(): { bubbles: CrossItem[]; gems: CrossItem[]; asOf: string } {
  const all: CrossItem[] = [];
  for (const cat of SNAP.categories) {
    const { rows } = snapshotBoardRows(cat, SNAP.generatedAt.slice(0, 10));
    for (const r of rows) {
      if (r.gap === null || r.publicRank === null || !r.wiki) continue;
      all.push({
        categoryKey: cat.key,
        categoryName: cat.name,
        slug: r.slug,
        name: r.name,
        aiRank: r.aiRank,
        publicRank: r.publicRank,
        gap: r.gap,
        totalViews: r.wiki.totalViews,
        shareUrl: r.shareUrl,
      });
    }
  }
  const bubbles = all
    .filter((x) => x.gap > 0)
    .sort((a, b) => b.gap - a.gap || b.totalViews - a.totalViews)
    .slice(0, 3);
  const gems = all
    .filter((x) => x.gap < 0)
    .sort((a, b) => a.gap - b.gap || b.totalViews - a.totalViews)
    .slice(0, 3);
  return { bubbles, gems, asOf: SNAP.generatedAt.slice(0, 10) };
}

/** 스냅샷 한 업종의 행을 계산(네트워크 없음). 공유 카드·횡단 발견·뉴스 계산 공용. */
function snapshotBoardRows(cat: SnapCategory, asOf: string): { rows: BubbleRow[]; maxAbsGap: number } {
  const rows = cat.entities.map((e) => {
    const wiki = wikiFromSnapshot(e.wiki, asOf);
    return makeShareRow(
      { id: e.id, slug: e.slug, name: e.name, aiRank: e.aiRank, previousRank: e.previousRank, score: e.score, wiki, overview: e.overview },
      cat.key,
    );
  });
  return attachRanks(rows);
}

/** 스냅샷만으로 계산한 보드(네트워크 없음 — 공유 카드 정적 페이지·메타데이터용). */
export function getSnapshotBoard(categoryKey: string): BubbleBoard | null {
  const cat = SNAP.categories.find((c) => c.key === categoryKey) ?? SNAP.categories.find((c) => c.key === DEFAULT_CATEGORY);
  if (!cat) return null;
  const asOf = SNAP.generatedAt.slice(0, 10);
  const { rows: ranked, maxAbsGap } = snapshotBoardRows(cat, asOf);
  const week = measurementWeek(SNAP.weekStart);
  for (const r of ranked) {
    r.ogUrl = bubbleOgPath({
      categoryName: cat.name,
      entity: r.name,
      aiRank: r.aiRank,
      publicRank: r.publicRank,
      views: r.wiki?.totalViews ?? null,
      gap: r.gap,
      weekShort: week?.isoLabel ?? "",
      wikiFrom: SNAP.wikiWindow.from,
      wikiTo: SNAP.wikiWindow.to,
    });
  }
  const withGap = ranked.filter((r) => r.gap !== null);
  const bubble = withGap.filter((r) => (r.gap as number) >= 1).sort((a, b) => (b.gap as number) - (a.gap as number) || a.aiRank - b.aiRank)[0] ?? null;
  const gem = withGap.filter((r) => (r.gap as number) <= -1).sort((a, b) => (a.gap as number) - (b.gap as number) || a.aiRank - b.aiRank)[0] ?? null;
  return {
    category: { key: cat.key, name: cat.name, blurb: cat.blurb, nameEn: cat.nameEn, questionCount: cat.questionCount, brandCount: cat.brandCount, genrankUrl: cat.genrankUrl },
    rows: ranked,
    bubble,
    gem,
    mappedCount: ranked.filter((r) => r.wiki !== null).length,
    excludedCount: ranked.filter((r) => r.wiki === null).length,
    maxAbsGap,
    week,
    weekStart: SNAP.weekStart,
    wikiFrom: SNAP.wikiWindow.from,
    wikiTo: SNAP.wikiWindow.to,
    wikiFallbackCount: ranked.filter((r) => r.wiki !== null).length,
    genrankLive: false,
    snapshotAsOf: asOf,
    categories: CATEGORY_TABS,
    models: MODELS,
    generatedAt: SNAP.generatedAt,
  };
}

/** 공유 카드 페이지용: 스냅샷에서 바로 찾는다(메타데이터·정적 생성용, 네트워크 없음). */
export function getSnapshotEntity(categoryKey: string, entitySlug: string): { cat: SnapCategory; entity: SnapEntity } | null {
  const cat = SNAP.categories.find((c) => c.key === categoryKey);
  if (!cat) return null;
  const entity = cat.entities.find((e) => e.slug === entitySlug || e.slug === decodeURIComponent(entitySlug));
  if (!entity) return null;
  return { cat, entity };
}

export function listShareParams(): { category: string; entity: string }[] {
  const out: { category: string; entity: string }[] = [];
  for (const cat of SNAP.categories) {
    for (const e of cat.entities) {
      if (e.wiki) out.push({ category: cat.key, entity: e.slug });
    }
  }
  return out;
}

export function bubbleOgPath(input: {
  categoryName: string;
  entity: string;
  aiRank: number;
  publicRank: number | null;
  views: number | null;
  gap: number | null;
  weekShort: string;
  wikiFrom: string;
  wikiTo: string;
}): string {
  const sp = new URLSearchParams();
  sp.set("layout", "bubble");
  sp.set("cat", input.categoryName);
  sp.set("entity", input.entity);
  sp.set("ai", String(input.aiRank));
  if (input.publicRank !== null) sp.set("pub", String(input.publicRank));
  if (input.views !== null) sp.set("views", String(input.views));
  if (input.gap !== null) sp.set("gap", String(input.gap));
  if (input.weekShort) sp.set("week", input.weekShort);
  sp.set("from", input.wikiFrom);
  sp.set("to", input.wikiTo);
  return `/api/og?${sp.toString()}`;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * v11 — 「발행 전 10초 팩트 영수증」
 *   실측 저울(영수증) · 뉴스 환산(배수/점유) · 전 업종 오늘의 뉴스감 1위.
 *   모든 숫자는 위 실측 응답(GenRank API v2 · Wikimedia Pageviews API)과
 *   같은 날 스냅샷에서 계산한다. 특정 항목을 하드코딩한 발견 수치는 없다.
 * ═══════════════════════════════════════════════════════════════════════════ */

const SNAP_AS_OF = SNAP.generatedAt.slice(0, 10);

export interface GlobalViewsEntry {
  categoryKey: string;
  categoryName: string;
  slug: string;
  name: string;
  aiRank: number;
  publicRank: number;
  gap: number;
  totalViews: number;
  shareUrl: string;
  genrankUrl: string;
  wikiUrl: string;
}

/** 8개 업종 위키 문서 연결 항목 전체의 30일 조회수 순위(스냅샷 기준). */
const GLOBAL_VIEWS: GlobalViewsEntry[] = (() => {
  const all: GlobalViewsEntry[] = [];
  for (const cat of SNAP.categories) {
    const { rows } = snapshotBoardRows(cat, SNAP_AS_OF);
    for (const r of rows) {
      if (!r.wiki || r.publicRank === null || r.gap === null) continue;
      all.push({
        categoryKey: cat.key,
        categoryName: cat.name,
        slug: r.slug,
        name: r.name,
        aiRank: r.aiRank,
        publicRank: r.publicRank,
        gap: r.gap,
        totalViews: r.wiki.totalViews,
        shareUrl: r.shareUrl,
        genrankUrl: r.genrankUrl,
        wikiUrl: r.wiki.url,
      });
    }
  }
  all.sort((a, b) => b.totalViews - a.totalViews || a.aiRank - b.aiRank);
  return all;
})();
const GLOBAL_VIEWS_RANK = new Map<string, number>(GLOBAL_VIEWS.map((e, i) => [`${e.categoryKey}:${e.slug}`, i + 1]));

export const GLOBAL_VIEWS_TOTAL = GLOBAL_VIEWS.length;

export function globalViewsRankOf(categoryKey: string, slug: string): number | null {
  return GLOBAL_VIEWS_RANK.get(`${categoryKey}:${slug}`) ?? null;
}

export interface SnapshotCategoryFact {
  categoryKey: string;
  categoryName: string;
  aiTop: { slug: string; name: string; views: number; genrankUrl: string } | null;
  viewsTop: {
    slug: string;
    name: string;
    views: number;
    aiRank: number;
    publicRank: number;
    gap: number;
    shareUrl: string;
    genrankUrl: string;
    wikiUrl: string;
  } | null;
  /** viewsTop.views / aiTop.views */
  ratio: number | null;
  /** viewsTop.views - aiTop.views */
  diffViews: number | null;
  /** AI 1위 = 위키 조회수 1위인가 */
  matches: boolean;
}

const SNAPSHOT_FACTS: SnapshotCategoryFact[] = SNAP.categories.map((cat) => {
  const { rows } = snapshotBoardRows(cat, SNAP_AS_OF);
  const mapped = rows.filter((r) => r.wiki !== null && r.publicRank !== null);
  const aiOne = rows.find((r) => r.aiRank === 1) ?? null;
  const top = [...mapped].sort((a, b) => b.wiki!.totalViews - a.wiki!.totalViews || a.aiRank - b.aiRank)[0] ?? null;
  const aiTop = aiOne && aiOne.wiki ? { slug: aiOne.slug, name: aiOne.name, views: aiOne.wiki.totalViews, genrankUrl: aiOne.genrankUrl } : null;
  const viewsTop =
    top && top.wiki && top.publicRank !== null && top.gap !== null
      ? {
          slug: top.slug,
          name: top.name,
          views: top.wiki.totalViews,
          aiRank: top.aiRank,
          publicRank: top.publicRank,
          gap: top.gap,
          shareUrl: top.shareUrl,
          genrankUrl: top.genrankUrl,
          wikiUrl: top.wiki.url,
        }
      : null;
  const ratio = aiTop && viewsTop && aiTop.views > 0 ? viewsTop.views / aiTop.views : null;
  const diffViews = aiTop && viewsTop ? viewsTop.views - aiTop.views : null;
  return {
    categoryKey: cat.key,
    categoryName: cat.name,
    aiTop,
    viewsTop,
    ratio,
    diffViews,
    matches: Boolean(aiTop && viewsTop && aiTop.slug === viewsTop.slug),
  };
});

function numKo(n: number): string {
  return n.toLocaleString("ko-KR");
}

function hasBatchim(word: string): boolean | null {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  return null;
}

/** 받침에 맞춘 조사: josa("송가인","을","를") → "송가인을". 한글 음절로 끝나지 않으면 "을(를)" 병기. */
export function josa(word: string, withB: string, withoutB: string): string {
  const h = hasBatchim(word);
  if (h === null) return `${word}${withB}(${withoutB})`;
  return `${word}${h ? withB : withoutB}`;
}

export interface NewsHeadline {
  asOf: string;
  categoryCount: number;
  itemsTotal: number;
  mappedTotal: number;
  /** AI 1위가 위키 조회수 1위와 일치한 업종 수 */
  aiOneMatchCount: number;
  headline: string;
  subline: string;
  top: {
    categoryKey: string;
    categoryName: string;
    ratio: number;
    diffViews: number;
    isGlobalViewsNo1: boolean;
    aiTop: { slug: string; name: string; views: number; genrankUrl: string };
    viewsTop: SnapshotCategoryFact["viewsTop"];
  } | null;
  facts: SnapshotCategoryFact[];
  biggestBubble: GlobalViewsEntry | null;
  biggestGem: GlobalViewsEntry | null;
  viewsChampion: GlobalViewsEntry | null;
  maxRatio: { categoryKey: string; categoryName: string; ratio: number; aiName: string; aiViews: number; topName: string; topViews: number } | null;
}

/**
 * 「오늘의 뉴스감 1위」 — 8개 업종 112개 항목 전체에서 자동 선정.
 * 선정 규칙(고정·공개): 업종마다 'AI 1위 항목의 30일 위키 조회수'와
 * '그 업종에서 위키 조회수가 가장 많은 항목'을 비교해, 그 절대 차이(회)가
 * 가장 큰 업종의 항목을 오늘의 뉴스감 1위로 삼는다.
 */
export function getHeadlineNews(): NewsHeadline {
  const itemsTotal = SNAP.categories.reduce((a, c) => a + c.entities.length, 0);
  const valid = SNAPSHOT_FACTS.filter((f) => f.aiTop && f.viewsTop && f.ratio !== null && f.diffViews !== null);
  const topFact = [...valid].sort((a, b) => (b.diffViews as number) - (a.diffViews as number))[0] ?? null;

  const biggestBubble =
    [...GLOBAL_VIEWS].filter((e) => e.gap > 0).sort((a, b) => b.gap - a.gap || b.totalViews - a.totalViews)[0] ?? null;
  const biggestGem =
    [...GLOBAL_VIEWS].filter((e) => e.gap < 0).sort((a, b) => a.gap - b.gap || b.totalViews - a.totalViews)[0] ?? null;
  const viewsChampion = GLOBAL_VIEWS[0] ?? null;

  const maxRatioFact = [...valid].sort((a, b) => (b.ratio as number) - (a.ratio as number))[0] ?? null;

  let top: NewsHeadline["top"] = null;
  let headline = "";
  let subline = "";
  if (topFact?.aiTop && topFact.viewsTop) {
    const vt = topFact.viewsTop;
    const at = topFact.aiTop;
    const isGlobalViewsNo1 = viewsChampion !== null && viewsChampion.slug === vt.slug && viewsChampion.categoryKey === topFact.categoryKey;
    top = {
      categoryKey: topFact.categoryKey,
      categoryName: topFact.categoryName,
      ratio: topFact.ratio as number,
      diffViews: topFact.diffViews as number,
      isGlobalViewsNo1,
      aiTop: at,
      viewsTop: vt,
    };
    headline = `${vt.name}, 30일 위키 ${numKo(vt.views)}회${isGlobalViewsNo1 ? " · 전 업종 1위" : ""} — AI 6곳은 ${topFact.categoryName} ${vt.aiRank}위로 꼽았다`;
    subline = `같은 분야 AI 1위 ${at.name}(${numKo(at.views)}회)의 ${ratioKo(topFact.ratio as number)}배 · 대중 ${vt.publicRank}위 · 격차 ${vt.gap > 0 ? `+${vt.gap}` : vt.gap < 0 ? `−${Math.abs(vt.gap)}` : "0"}계단`;
  }

  return {
    asOf: SNAP_AS_OF,
    categoryCount: SNAP.categories.length,
    itemsTotal,
    mappedTotal: GLOBAL_VIEWS_TOTAL,
    aiOneMatchCount: SNAPSHOT_FACTS.filter((f) => f.matches).length,
    headline,
    subline,
    top,
    facts: SNAPSHOT_FACTS,
    biggestBubble,
    biggestGem,
    viewsChampion,
    maxRatio:
      maxRatioFact?.aiTop && maxRatioFact.viewsTop && maxRatioFact.ratio !== null
        ? {
            categoryKey: maxRatioFact.categoryKey,
            categoryName: maxRatioFact.categoryName,
            ratio: maxRatioFact.ratio,
            aiName: maxRatioFact.aiTop.name,
            aiViews: maxRatioFact.aiTop.views,
            topName: maxRatioFact.viewsTop.name,
            topViews: maxRatioFact.viewsTop.views,
          }
        : null,
  };
}

/* ─────────── v11: 발행 전 판정 영수증 (클라이언트로 내려가는 슬림 행) ─────────── */

export interface ReceiptRow {
  slug: string;
  name: string;
  aiRank: number;
  publicRank: number | null;
  gap: number | null;
  totalViews: number | null;
  avgViews: number | null;
  verdict: Verdict;
  /** 같은 업종 위키 조회수 1위의 조회수 ÷ 이 항목 조회수 (≥1). 본인이 1위면 1. */
  ratioToTop: number | null;
  topName: string | null;
  topViews: number | null;
  /** 이 항목 조회수 ÷ AI 1위 항목 조회수. AI 1위 본인이면 1. */
  vsAiTop: number | null;
  aiTopName: string | null;
  aiTopViews: number | null;
  /** 전 업종 위키 연결 항목(103) 중 조회수 순위 */
  globalRank: number | null;
  genrankUrl: string;
  wikiUrl: string | null;
  sharePath: string;
  /** 복붙용 기사 팩트체크 리드문 (실측 숫자로 서버에서 생성) */
  lead: string;
}

export interface ReceiptBoardData {
  categoryKey: string;
  categoryName: string;
  categoryBlurb: string;
  categoryGenrankUrl: string;
  brandCount: number | null;
  questionCount: number | null;
  weekIso: string;
  weekStart: string;
  wikiFrom: string;
  wikiTo: string;
  rows: ReceiptRow[];
  defaultSlug: string | null;
  mappedCount: number;
  excludedCount: number;
  rowCount: number;
  globalTotal: number;
}

/** 복붙용 기사 팩트체크 리드문 — 실측 숫자만으로 서버에서 생성한다. */
export function buildLeadText(input: {
  name: string;
  categoryName: string;
  aiRank: number;
  publicRank: number | null;
  gap: number | null;
  totalViews: number | null;
  weekIso: string;
  wikiFrom: string;
  wikiTo: string;
  mappedCount: number;
  topName: string | null;
  topViews: number | null;
  ratioToTop: number | null;
  aiTopName: string | null;
  aiTopViews: number | null;
  vsAiTop: number | null;
  globalRank: number | null;
  globalTotal: number;
}): string {
  const src = `출처: GenRank.com API v2(${input.weekIso} 한국어 주간 인덱스) · Wikimedia Pageviews API(ko.wikipedia, 봇 제외 user)`;
  const window = `한국어 위키백과 최근 30일(${input.wikiFrom}~${input.wikiTo})`;
  if (input.totalViews === null || input.publicRank === null || input.gap === null) {
    return `GenRank AI 6곳은 ${josa(input.name, "을", "를")} ${input.categoryName} ${input.aiRank}위로 꼽았지만, 한국어 위키백과에서 단일 문서를 확인할 수 없어 조회수 집계에서 제외했습니다(AI 순위는 GenRank 실측값 그대로). ${src}`;
  }
  const tail =
    input.globalRank !== null
      ? ` 전 업종 위키 연결 ${input.globalTotal}개 항목 중 조회수 ${input.globalRank}위다.`
      : "";
  const gapAbs = Math.abs(input.gap);
  if (input.gap >= 2) {
    const topPart =
      input.topName && input.topViews && input.ratioToTop && input.ratioToTop > 1.05
        ? ` 같은 분야 위키 조회수 1위 ${josa(input.topName, "이", "가")} ${numKo(input.topViews)}회, ${input.name}보다 ${ratioKo(input.ratioToTop)}배 많다(즉 ${josa(input.name, "은", "는")} 그 1/${ratioKo(input.ratioToTop)} 수준).`
        : " 같은 분야에서 위키 조회수가 가장 많은 항목이다.";
    return `AI 6곳 추천 순위(GenRank ${input.weekIso})는 ${josa(input.name, "을", "를")} ${input.categoryName} ${input.aiRank}위로 꼽았다. 그러나 ${window} 실제 조회수는 ${numKo(input.totalViews)}회로,${topPart} 위키 문서가 연결된 ${input.categoryName} ${input.mappedCount}개 항목 중 대중 순위로는 ${input.publicRank}위 — AI 순위와 ${gapAbs}계단 차이다.${tail} ${src}`;
  }
  if (input.gap <= -2) {
    const aiPart =
      input.aiTopName && input.aiTopViews && input.vsAiTop && input.vsAiTop > 1.05
        ? ` 같은 분야 AI 1위 ${josa(input.aiTopName, "이", "가")} ${numKo(input.aiTopViews)}회이므로 이 항목의 조회수가 ${ratioKo(input.vsAiTop)}배다.`
        : "";
    return `AI 6곳 추천 순위(GenRank ${input.weekIso})는 ${josa(input.name, "을", "를")} ${input.categoryName} ${input.aiRank}위로 꼽았지만, ${window} 실제 조회수는 ${numKo(input.totalViews)}회로 위키 문서가 연결된 ${input.categoryName} ${input.mappedCount}개 항목 중 ${input.publicRank}위다.${aiPart} AI 추천과 대중 관심의 격차는 −${gapAbs}계단이다.${tail} ${src}`;
  }
  return `AI 6곳 추천 순위(GenRank ${input.weekIso})는 ${josa(input.name, "을", "를")} ${input.categoryName} ${input.aiRank}위로 꼽았고, ${window} 실제 조회수는 ${numKo(input.totalViews)}회(위키 연결 ${input.mappedCount}개 중 대중 ${input.publicRank}위)로 격차는 ${gapAbs}계단이다.${tail} ${src}`;
}

/**
 * 현재 보드(실시간 순위 + 실시간 위키 조회수, 실패 시 스냅샷)의 각 행으로
 * 「발행 전 판정 영수증」 클라이언트 데이터를 만든다.
 * - 뉴스 환산: 같은 분야 위키 1위 대비 배수 · AI 1위 대비 배수 · 전 업종 순위(스냅샷 기준)
 * - 리드문: 실측 숫자 기반 복붙용 문장
 */
export function buildReceiptBoardData(board: BubbleBoard): ReceiptBoardData {
  const key = board.category.key;
  const weekIso = board.week?.isoLabel ?? "측정 주차";
  const mapped = board.rows.filter((r) => r.wiki !== null);
  const top = [...mapped].sort((a, b) => b.wiki!.totalViews - a.wiki!.totalViews || a.aiRank - b.aiRank)[0] ?? null;
  const aiTop = board.rows.find((r) => r.aiRank === 1) ?? null;

  const rows: ReceiptRow[] = board.rows.map((r) => {
    const views = r.wiki?.totalViews ?? null;
    const avgViews = r.wiki && r.wiki.days.length > 0 ? Math.round(r.wiki.totalViews / r.wiki.days.length) : null;
    const ratioToTop = views !== null && views > 0 && top?.wiki ? top.wiki.totalViews / views : null;
    const vsAiTop = views !== null && views > 0 && aiTop?.wiki ? views / aiTop.wiki.totalViews : null;
    const globalRank = r.wiki ? globalViewsRankOf(key, r.slug) : null;
    const lead = buildLeadText({
      name: r.name,
      categoryName: board.category.name,
      aiRank: r.aiRank,
      publicRank: r.publicRank,
      gap: r.gap,
      totalViews: views,
      weekIso,
      wikiFrom: board.wikiFrom,
      wikiTo: board.wikiTo,
      mappedCount: mapped.length,
      topName: top?.name ?? null,
      topViews: top?.wiki?.totalViews ?? null,
      ratioToTop,
      aiTopName: aiTop?.name ?? null,
      aiTopViews: aiTop?.wiki?.totalViews ?? null,
      vsAiTop,
      globalRank,
      globalTotal: GLOBAL_VIEWS_TOTAL,
    });
    return {
      slug: r.slug,
      name: r.name,
      aiRank: r.aiRank,
      publicRank: r.publicRank,
      gap: r.gap,
      totalViews: views,
      avgViews,
      verdict: r.verdict,
      ratioToTop,
      topName: top?.name ?? null,
      topViews: top?.wiki?.totalViews ?? null,
      vsAiTop,
      aiTopName: aiTop?.name ?? null,
      aiTopViews: aiTop?.wiki?.totalViews ?? null,
      globalRank,
      genrankUrl: r.genrankUrl,
      wikiUrl: r.wiki?.url ?? null,
      sharePath: r.shareUrl,
      lead,
    };
  });

  const mappedSorted = board.rows.filter((r) => r.wiki !== null).sort((a, b) => a.aiRank - b.aiRank);
  const defaultSlug = board.bubble?.slug ?? board.gem?.slug ?? mappedSorted[0]?.slug ?? board.rows[0]?.slug ?? null;

  return {
    categoryKey: key,
    categoryName: board.category.name,
    categoryBlurb: board.category.blurb,
    categoryGenrankUrl: board.category.genrankUrl,
    brandCount: board.category.brandCount,
    questionCount: board.category.questionCount,
    weekIso,
    weekStart: board.weekStart,
    wikiFrom: board.wikiFrom,
    wikiTo: board.wikiTo,
    rows,
    defaultSlug,
    mappedCount: mapped.length,
    excludedCount: board.rows.length - mapped.length,
    rowCount: board.rows.length,
    globalTotal: GLOBAL_VIEWS_TOTAL,
  };
}

/**
 * 「뉴스 환산 한 줄」 — 이 서비스가 아니면 모르는 한 줄을 실측 숫자로 서버 계산한다.
 * 대조 카드(거품 1위·보석 1위)와 영수증에서 같은 문장을 쓴다.
 */
export function newsConversionLine(
  row: ReceiptRow,
  globalTotal: number,
): string {
  const nf = (n: number | null | undefined): string =>
    n === null || n === undefined ? "–" : n.toLocaleString("ko-KR");
  if (row.totalViews === null || row.publicRank === null) {
    return "한국어 위키백과에서 단일 문서를 확인할 수 없어 조회수 집계에서 제외했습니다.";
  }
  const globalPart = row.globalRank !== null ? ` · 전 업종 위키 연결 ${globalTotal}개 중 조회수 ${row.globalRank}위` : "";
  if (row.gap !== null && row.gap >= 2) {
    if (row.topName && row.topViews !== null && row.ratioToTop && row.ratioToTop > 1.05) {
      return `AI 1위인데 실제 조회수는 같은 분야 위키 1위 ${row.topName}(${nf(row.topViews)}회)의 1/${ratioKo(row.ratioToTop)} (${nf(row.totalViews)}회)${globalPart}`;
    }
    return `AI 1위인데 실제 위키 조회수는 ${nf(row.totalViews)}회${globalPart}`;
  }
  if (row.gap !== null && row.gap <= -2) {
    if (row.aiTopName && row.aiTopViews !== null && row.vsAiTop && row.vsAiTop > 1.05) {
      return `AI ${row.aiRank}위인데 실제 조회수는 AI 1위 ${row.aiTopName}(${nf(row.aiTopViews)}회)의 ${ratioKo(row.vsAiTop)}배 (${nf(row.totalViews)}회)${globalPart}`;
    }
    return `AI ${row.aiRank}위인데 실제 위키 조회수는 ${nf(row.totalViews)}회${globalPart}`;
  }
  return `AI ${row.aiRank}위 · 대중 ${row.publicRank}위로 격차가 크지 않은 균형 항목${globalPart}`;
}

/** 업종별 동적 OG 이미지 주소(`/api/og?layout=category`) — 스냅샷 실측값으로 만든다. */
export function categoryOgPath(fact: SnapshotCategoryFact, weekIso: string, from: string, to: string): string {
  const sp = new URLSearchParams();
  sp.set("layout", "category");
  sp.set("cat", fact.categoryName);
  if (fact.aiTop) {
    sp.set("aiName", fact.aiTop.name);
    sp.set("aiViews", String(fact.aiTop.views));
  }
  if (fact.viewsTop) {
    sp.set("topName", fact.viewsTop.name);
    sp.set("topViews", String(fact.viewsTop.views));
    sp.set("topAiRank", String(fact.viewsTop.aiRank));
    sp.set("gap", String(fact.viewsTop.gap));
  }
  if (fact.ratio !== null) sp.set("ratio", ratioKo(fact.ratio));
  sp.set("week", weekIso);
  sp.set("from", from);
  sp.set("to", to);
  return `/api/og?${sp.toString()}`;
}

export function getSnapshotCategoryFact(categoryKey: string): SnapshotCategoryFact | null {
  return SNAPSHOT_FACTS.find((f) => f.categoryKey === categoryKey) ?? null;
}
