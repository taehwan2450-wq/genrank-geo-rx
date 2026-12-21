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
    const rows: BubbleRow[] = cat.entities.map((e) => {
      const wiki = wikiFromSnapshot(e.wiki, SNAP.generatedAt.slice(0, 10));
      const row = makeShareRow(
        { id: e.id, slug: e.slug, name: e.name, aiRank: e.aiRank, previousRank: e.previousRank, score: e.score, wiki, overview: e.overview },
        cat.key,
      );
      return row;
    });
    attachRanks(rows);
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

/** 스냅샷만으로 계산한 보드(네트워크 없음 — 공유 카드 정적 페이지·메타데이터용). */
export function getSnapshotBoard(categoryKey: string): BubbleBoard | null {
  const cat = SNAP.categories.find((c) => c.key === categoryKey) ?? SNAP.categories.find((c) => c.key === DEFAULT_CATEGORY);
  if (!cat) return null;
  const asOf = SNAP.generatedAt.slice(0, 10);
  const rows = cat.entities.map((e) => {
    const wiki = wikiFromSnapshot(e.wiki, asOf);
    return makeShareRow(
      { id: e.id, slug: e.slug, name: e.name, aiRank: e.aiRank, previousRank: e.previousRank, score: e.score, wiki, overview: e.overview },
      cat.key,
    );
  });
  const { rows: ranked, maxAbsGap } = attachRanks(rows);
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
