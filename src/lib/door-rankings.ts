/**
 * door-check 순위·측정 주 로더 (서버 전용).
 *
 * - 순위와 측정 주는 GenRank API v2
 *   `GET /categories/{key}/rankings?language=ko&limit=50` 에서 받는다.
 * - 제품별(per-item)로 처리한다: 응답에 그 제품이 있으면 그 응답의 순위·측정 주를 쓰고,
 *   응답에 없는 제품만 저장본(`rankings-snapshot.json`)과 그 저장본의 측정 주를 쓴다.
 *   그래서 한 번의 응답에 일부 제품만 있어도 화면은 제품마다 실제 측정 주를 따로 표시한다.
 * - 주 1회 갱신: `'use cache'` + `cacheLife({ revalidate: 7일 })` + `cacheTag('door-rankings')`.
 *   `/api/rankings/refresh`(Vercel Cron 주 1회, CRON_SECRET 보호)가 태그를 무효화하면 다음 요청에서 다시 읽는다.
 * - API 호출이 실패하거나(한도 초과·지연·키 없음) 값이 비면 저장본을 조용히 보여 준다.
 * - GENRANK_API_KEY 는 이 서버 모듈에서 process.env 로만 읽으며 클라이언트로 전달하지 않는다.
 */

import { cacheLife, cacheTag } from "next/cache";
import doorDataJson from "@/data/door-check-data.json";
import snapshotJson from "@/data/rankings-snapshot.json";
import { DOOR_CATEGORIES, DOOR_PRODUCTS, genrankEntityHref } from "./door-products";
import { genrankGet } from "./genrank";
import { measurementWeek } from "./week";

export const DOOR_RANKINGS_TAG = "door-rankings";
/** 주 1회 갱신 (초) */
export const DOOR_RANKINGS_REVALIDATE_SECONDS = 7 * 24 * 60 * 60;

interface RankingItemSnapshot {
  slug: string;
  genrankSlug?: string | null;
  name: string;
  genrankName?: string | null;
  category: string;
  categoryLabel: string;
  rank: number;
  score: number;
  previousRank: number | null;
  weekStart?: string | null;
}
interface RankingsSnapshot {
  generatedAt: string;
  weekStart: string;
  previousWeek: string | null;
  source: string;
  note: string;
  categories: Record<string, { key: string; label: string; total: number | null; weekStart: string | null; previousWeek: string | null }>;
  items: Record<string, RankingItemSnapshot>;
}

export interface DoorProductAnswerStat {
  id: string;
  name: string;
  mentions: number;
  sizeMentions: number;
  sizeKeys: string[];
}

interface DoorAnswersJson {
  meta: { answersOk: number; answersTotal: number; questions: number; periodStart: string; periodEnd: string; sizeMethod?: string };
  passage: {
    headline: number;
    widthOnly: number;
    widthTerms: Record<string, number>;
    banip: number;
    listSixUnion: number;
    strictTongro: number;
  };
  doorOpen: number;
  products: Record<string, DoorProductAnswerStat>;
}

const SNAPSHOT = snapshotJson as unknown as RankingsSnapshot;
export const DOOR_DATA = doorDataJson as unknown as DoorAnswersJson;

export interface DoorItem {
  id: string;
  name: string;
  kind: string;
  w: number;
  d: number;
  h: number;
  /** 사이트 주소 /p/{slug} */
  slug: string;
  genrankSlug: string;
  catKey: string;
  cat: string;
  specSource: string;
  specUrl: string;
  rank: number;
  score: number | null;
  previousRank: number | null;
  /** 이 제품이 나온 AI 답변 수 (answers.jsonl 3,496편) */
  all: number;
  /** 원문 직접 판독: 이 제품 자체의 크기(cm/mm)를 말한 답변 수 */
  cm: number;
  /** GenRank 항목 원문 https://www.genrank.com/ko-kr/e/{genrankSlug} */
  entityUrl: string;
  /** 이 제품 순위의 실제 측정 주 */
  weekStart: string;
  weekIso: string;
  weekShort: string;
  weekFull: string;
  source: "live" | "snapshot";
}

export interface DoorRankings {
  /** 저장본을 만든 시각 */
  generatedAt: string;
  /** 제품별 측정 주 중 가장 최근 주 */
  weekStart: string;
  weekShort: string;
  weekFull: string;
  weekRange: string;
  /** live = 모두 이번 요청 응답, snapshot = 모두 저장본, mixed = 제품별 혼합 */
  source: "live" | "snapshot" | "mixed";
  items: DoorItem[];
}

interface RankingsResponse {
  week_start?: string;
  previous_week?: string;
  total?: number;
  rankings?: { slug: string; name: string; rank: number; score: number; previous_rank?: number | null }[];
}

interface LiveItem {
  rank: number;
  score: number;
  previousRank: number | null;
  weekStart: string;
}

/** 사이트 제품 slug → GenRank 엔티티 slug */
const GENRANK_SLUG_TO_SITE_SLUG: Record<string, string> = Object.fromEntries(
  DOOR_PRODUCTS.map((p) => [p.genrankSlug, p.slug]),
);

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

function weekOf(weekStartRaw: string | null | undefined): ReturnType<typeof measurementWeek> {
  const w = measurementWeek(weekStartRaw);
  if (w) return w;
  return measurementWeek(SNAPSHOT.weekStart);
}

/**
 * 제품별(per-item) 순위 합성.
 * liveItems 에 있는 제품만 응답 값(과 그 응답의 weekStart)을 쓰고, 없으면 저장본 그 주를 쓴다.
 */
export function assembleDoorRankings(liveItems: Record<string, LiveItem> | null): DoorRankings {
  const items: DoorItem[] = DOOR_PRODUCTS.map((p) => {
    const snap = SNAPSHOT.items[p.slug];
    const snapCatWeek = snap ? SNAPSHOT.categories[snap.category]?.weekStart : null;
    const live = liveItems?.[p.slug];
    const weekStart = live?.weekStart ?? snap?.weekStart ?? snapCatWeek ?? SNAPSHOT.weekStart;
    const wk = weekOf(weekStart);
    const ans = DOOR_DATA.products[p.slug];
    return {
      id: p.id,
      name: p.name,
      kind: p.kind,
      w: p.w,
      d: p.d,
      h: p.h,
      slug: p.slug,
      genrankSlug: p.genrankSlug,
      catKey: p.catKey,
      cat: p.cat,
      specSource: p.specSource,
      specUrl: p.specUrl,
      rank: live?.rank ?? snap?.rank ?? 0,
      score: live?.score ?? snap?.score ?? null,
      previousRank: live?.previousRank ?? snap?.previousRank ?? null,
      all: ans?.mentions ?? 0,
      cm: ans?.sizeMentions ?? 0,
      entityUrl: genrankEntityHref(p.genrankSlug),
      weekStart,
      weekIso: wk?.isoLabel ?? weekStart,
      weekShort: wk?.short ?? weekStart,
      weekFull: wk?.full ?? `GenRank 측정 주차 (${weekStart})`,
      source: live ? "live" : "snapshot",
    };
  });

  // 가장 최근 측정 주를 대표 주로 둔다.
  const latestWeek = items
    .map((i) => i.weekStart)
    .filter((w) => /^\d{4}-\d{2}-\d{2}$/.test(w))
    .sort()
    .at(-1) ?? SNAPSHOT.weekStart;
  const wk = weekOf(latestWeek);
  const liveCount = items.filter((i) => i.source === "live").length;
  return {
    generatedAt: SNAPSHOT.generatedAt,
    weekStart: wk?.weekStart ?? latestWeek,
    weekShort: wk?.short ?? latestWeek,
    weekFull: wk?.full ?? `GenRank 측정 주차 (${latestWeek})`,
    weekRange: wk?.rangeLabel ?? "",
    source: liveCount === 0 ? "snapshot" : liveCount === items.length ? "live" : "mixed",
    items,
  };
}

/** 저장본만으로 만든 순위 (동기 — 정적 파라미터·메타데이터·폴백용) */
export function getSnapshotDoorRankings(): DoorRankings {
  return assembleDoorRankings(null);
}

/**
 * GenRank API 응답(카테고리별)에서 제품별로 실시간 순위만 뽑는다.
 * 응답에 없는 제품은 결과에 넣지 않는다 → 그 제품만 저장본으로 폴백된다.
 * 한 카테고리 응답이 실패해도 다른 카테고리 응답의 제품은 실시간으로 쓸 수 있다.
 */
export function collectLiveItems(responses: (RankingsResponse | null | undefined)[]): Record<string, LiveItem> {
  const liveItems: Record<string, LiveItem> = {};
  for (const res of responses) {
    if (!res || !Array.isArray(res.rankings)) continue;
    if (!res.week_start || !/^\d{4}-\d{2}-\d{2}$/.test(res.week_start)) continue;
    for (const row of res.rankings) {
      const siteSlug = GENRANK_SLUG_TO_SITE_SLUG[row.slug];
      if (!siteSlug) continue;
      if (typeof row.rank !== "number" || typeof row.score !== "number") continue;
      liveItems[siteSlug] = {
        rank: row.rank,
        score: r1(row.score),
        previousRank: typeof row.previous_rank === "number" ? row.previous_rank : null,
        weekStart: res.week_start,
      };
    }
  }
  return liveItems;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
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

const CATEGORY_KEYS = DOOR_CATEGORIES.map((c) => c.key);
const LIVE_TIMEOUT_MS = 3000;

/**
 * 주 1회 캐시되는 순위 로더. 제품별로 API 응답을 쓰고, 응답에 없는 제품만 저장본으로 폴백한다.
 */
export async function getDoorRankings(): Promise<DoorRankings> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: DOOR_RANKINGS_REVALIDATE_SECONDS, expire: DOOR_RANKINGS_REVALIDATE_SECONDS * 2 });
  cacheTag(DOOR_RANKINGS_TAG);

  const mode = (process.env.DOOR_RANKINGS_MODE ?? "").toLowerCase();
  const hasKey = Boolean(process.env.GENRANK_API_KEY && process.env.GENRANK_API_KEY.trim());
  if (mode === "snapshot" || !hasKey) {
    return getSnapshotDoorRankings();
  }

  const settled = await Promise.allSettled(
    CATEGORY_KEYS.map((key) =>
      withTimeout(
        genrankGet<RankingsResponse>(
          `/categories/${key}/rankings`,
          { language: "ko", limit: 50 },
          { ttlMs: DOOR_RANKINGS_REVALIDATE_SECONDS * 1000 },
        ),
        LIVE_TIMEOUT_MS,
      ),
    ),
  );
  const responses = settled.map((s) => (s.status === "fulfilled" ? s.value : null));
  const liveItems = collectLiveItems(responses);
  if (Object.keys(liveItems).length === 0) return getSnapshotDoorRankings();
  return assembleDoorRankings(liveItems);
}

/** 제품 slug 로 단일 제품을 가져온다 (없으면 undefined) */
export async function getDoorItem(slug: string): Promise<{ item: DoorItem; rankings: DoorRankings } | null> {
  const rankings = await getDoorRankings();
  const item = rankings.items.find((i) => i.slug === slug);
  return item ? { item, rankings } : null;
}
