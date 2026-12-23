/**
 * v13.2 카탈로그 서버 로더.
 * - GenRank API v2 `/categories/{key}/rankings?language=ko&limit=50` (순위·점수·전주 순위·카테고리 1위·주간 변동)
 *   + `/categories/{key}/matrix?language=ko&limit=50` (최근 4주 AI 6곳 모델별 언급/시도 편차) 를 서버에서만 호출한다.
 * - 응답은 메모리 TTL 캐시(5분) + 새 측정 주차 자동 갱신(genrank.ts) 을 거친다.
 * - 실패/지연 시 src/data/catalog-snapshot.json(실측 프로브 2026-52주)으로 폴백하고
 *   화면에 그 사실을 그대로 표시한다. (키는 process.env.GENRANK_API_KEY 에서만 읽음)
 */

import snapshotJson from "@/data/catalog-snapshot.json";
import {
  CATEGORIES,
  ITEMS,
  ITEM_BY_SLUG,
  WEEK_SNAPSHOT_START,
  genrankCategoryUrl,
  genrankEntityUrl,
  type ItemSpec,
} from "./catalog-specs";
import { genrankGet } from "./genrank";
import { measurementWeek } from "./week";

export interface CatalogMatrixCell {
  modelId: string;
  modelName: string;
  trials: number;
  mentions: number;
}
export interface CatalogMatrix {
  trials: number;
  mentions: number;
  cells: CatalogMatrixCell[];
  spread: number;
  maxMentions: number;
  minMentions: number;
  maxModel: string;
  minModel: string;
  fromWeek: string | null;
  toWeek: string | null;
}
export interface CatalogTop {
  slug: string;
  name: string;
  rank: number;
  score: number;
  previousRank: number | null;
}
export interface CatalogMover {
  slug: string;
  name: string;
  rank: number;
  previousRank: number;
  score: number;
}
export interface CatalogSurface {
  modelId: string;
  name: string;
  role: string;
  weight: number;
}

interface SnapshotItem {
  slug: string;
  name: string;
  rank: number;
  score: number;
  previousRank: number | null;
  matrix?: CatalogMatrix | null;
}
interface SnapshotCategory {
  key: string;
  name: string;
  nameEn: string;
  total: number;
  weekStart: string;
  previousWeek?: string | null;
  top?: CatalogTop | null;
  surfaces?: CatalogSurface[];
  window?: { fromWeek: string | null; toWeek: string | null } | null;
  movers?: CatalogMover[];
  items: Record<string, SnapshotItem>;
}
interface SnapshotFile {
  generatedAt: string;
  source: string;
  weekStart: string;
  previousWeek?: string | null;
  categories: Record<string, SnapshotCategory>;
}
const SNAPSHOT = snapshotJson as unknown as SnapshotFile;

export interface CatalogItem extends ItemSpec {
  name: string;
  rank: number;
  score: number;
  previousRank: number | null;
  /** previousRank − rank (양수 = 순위 상승) */
  delta: number | null;
  /** 카테고리 1위 점수 − 이 항목 점수 (같은 카테고리·같은 주차에서만 비교) */
  scoreGapToTop: number | null;
  /** 이 항목 점수 ÷ 카테고리 1위 점수 × 100 */
  scorePctOfTop: number | null;
  genrankUrl: string;
  categoryName: string;
  live: boolean;
  /** 최근 4주 AI 6곳 모델별 언급/시도 (GenRank matrix 응답) */
  matrix: CatalogMatrix | null;
}

export interface CatalogCategory {
  key: string;
  name: string;
  short: string;
  blurb: string;
  url: string;
  genrankUrl: string;
  total: number;
  top: CatalogTop | null;
  surfaces: CatalogSurface[];
  window: { fromWeek: string | null; toWeek: string | null } | null;
  movers: CatalogMover[];
  items: CatalogItem[];
}

export type CatalogSource = "live" | "mixed" | "snapshot";

export interface RoomCatalog {
  weekStart: string;
  previousWeek: string;
  weekIso: string;
  weekShort: string;
  weekFull: string;
  weekRange: string;
  generatedAt: string;
  fetchedAt: string;
  categories: CatalogCategory[];
  bySlug: Record<string, CatalogItem>;
  source: CatalogSource;
  sourceLabel: string;
  notice: string | null;
  liveCategories: number;
  totalCategories: number;
}

const SOURCE_LABEL: Record<CatalogSource, string> = {
  live: "GenRank API v2 실시간",
  mixed: "실시간 + 실측 스냅샷 혼합",
  snapshot: "실측 스냅샷 폴백",
};

function weekFields(weekStartRaw: string) {
  const w = measurementWeek(weekStartRaw);
  return {
    weekStart: w?.weekStart ?? weekStartRaw,
    weekIso: w?.isoLabel ?? "측정 주차",
    weekShort: w?.short ?? weekStartRaw,
    weekFull: w?.full ?? `GenRank 측정 주차 (${weekStartRaw})`,
    weekRange: w?.rangeLabel ?? "",
  };
}

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function normalizeMatrix(raw: {
  trials?: number;
  mentions?: number;
  cells: { modelId: string; modelName: string; trials: number; mentions: number }[];
  fromWeek: string | null;
  toWeek: string | null;
}): CatalogMatrix | null {
  if (!raw.cells || raw.cells.length === 0) return null;
  const mentions = raw.cells.map((c) => c.mentions);
  const maxM = Math.max(...mentions);
  const minM = Math.min(...mentions);
  return {
    trials: raw.trials ?? raw.cells.reduce((s, c) => s + c.trials, 0),
    mentions: raw.mentions ?? raw.cells.reduce((s, c) => s + c.mentions, 0),
    cells: raw.cells,
    spread: maxM - minM,
    maxMentions: maxM,
    minMentions: minM,
    maxModel: raw.cells[mentions.indexOf(maxM)]?.modelName ?? "",
    minModel: raw.cells[mentions.indexOf(minM)]?.modelName ?? "",
    fromWeek: raw.fromWeek,
    toWeek: raw.toWeek,
  };
}

function buildCatalog(opts: {
  weekStart: string;
  previousWeek: string;
  source: CatalogSource;
  notice: string | null;
  liveByCategory: Record<
    string,
    {
      weekStart: string;
      previousWeek: string;
      total: number;
      rankings: { slug: string; name: string; rank: number; score: number; previous_rank: number | null }[];
      matrix: {
        cellsBySlug: Record<string, { trials: number; mentions: number; cells: { modelId: string; modelName: string; trials: number; mentions: number }[] }>;
        surfaces: CatalogSurface[];
        window: { fromWeek: string | null; toWeek: string | null } | null;
      } | null;
    } | null
  >;
  fetchedAt: string;
}): RoomCatalog {
  const wk = weekFields(opts.weekStart);
  const categories: CatalogCategory[] = CATEGORIES.map((cat) => {
    const snapCat = SNAPSHOT.categories[cat.key];
    const live = opts.liveByCategory[cat.key] ?? null;
    const liveRows = live?.rankings ?? [];
    const topRow = liveRows[0] ?? null;
    const top: CatalogTop | null = live
      ? topRow
        ? { slug: topRow.slug, name: topRow.name, rank: topRow.rank, score: r1(topRow.score), previousRank: topRow.previous_rank ?? null }
        : null
      : snapCat?.top
        ? { ...snapCat.top }
        : null;
    const topScore = top?.score ?? null;
    const surfaces = live?.matrix?.surfaces ?? snapCat?.surfaces ?? [];
    const window = live?.matrix?.window ?? snapCat?.window ?? null;
    const movers: CatalogMover[] = live
      ? liveRows
          .filter((r) => r.previous_rank !== null && r.previous_rank !== undefined)
          .map((r) => ({ slug: r.slug, name: r.name, rank: r.rank, previousRank: r.previous_rank as number, score: r.score }))
          .sort((a, b) => Math.abs(b.previousRank - b.rank) - Math.abs(a.previousRank - a.rank))
          .slice(0, 3)
      : (snapCat?.movers ?? []).slice(0, 3);

    const items = ITEMS.filter((s) => s.category === cat.key).map((spec) => {
      const snapItem = snapCat?.items[spec.slug];
      const liveRow = liveRows.find((r) => r.slug === spec.slug) ?? null;
      const name = liveRow?.name ?? snapItem?.name ?? spec.slug;
      const rank = liveRow?.rank ?? snapItem?.rank ?? 0;
      const scoreRaw = liveRow?.score ?? snapItem?.score ?? 0;
      const previousRank = liveRow ? (liveRow.previous_rank ?? null) : (snapItem?.previousRank ?? null);
      const delta = previousRank !== null ? previousRank - rank : null;
      const liveMatrixCell = live?.matrix?.cellsBySlug?.[spec.slug] ?? null;
      const matrix: CatalogMatrix | null = liveMatrixCell
        ? normalizeMatrix({ ...liveMatrixCell, fromWeek: window?.fromWeek ?? null, toWeek: window?.toWeek ?? null })
        : live
          ? (snapItem?.matrix ?? null)
          : (snapItem?.matrix ?? null);
      const score = r1(scoreRaw);
      return {
        ...spec,
        name,
        rank,
        score,
        previousRank,
        delta,
        scoreGapToTop: topScore !== null ? r1(topScore - score) : null,
        scorePctOfTop: topScore !== null && topScore > 0 ? Math.round((score / topScore) * 100) : null,
        genrankUrl: genrankEntityUrl(spec.slug),
        categoryName: cat.name,
        live: Boolean(liveRow),
        matrix,
      } satisfies CatalogItem;
    });
    return {
      key: cat.key,
      name: cat.name,
      short: cat.short,
      blurb: cat.blurb,
      url: `/palette/${cat.key}`,
      genrankUrl: genrankCategoryUrl(cat.key),
      total: live?.total ?? snapCat?.total ?? 0,
      top,
      surfaces,
      window,
      movers,
      items,
    };
  });
  const bySlug: Record<string, CatalogItem> = {};
  for (const c of categories) for (const it of c.items) bySlug[it.slug] = it;
  const liveCount = Object.values(opts.liveByCategory).filter(Boolean).length;
  return {
    ...wk,
    previousWeek: opts.previousWeek,
    generatedAt: SNAPSHOT.generatedAt,
    fetchedAt: opts.fetchedAt,
    categories,
    bySlug,
    source: opts.source,
    sourceLabel: SOURCE_LABEL[opts.source],
    notice: opts.notice,
    liveCategories: liveCount,
    totalCategories: CATEGORIES.length,
  };
}

/** 동기 스냅샷 카탈로그 (metadata·sitemap·정적 페이지용) */
export function getSnapshotCatalog(): RoomCatalog {
  return buildCatalog({
    weekStart: SNAPSHOT.weekStart || WEEK_SNAPSHOT_START,
    previousWeek: SNAPSHOT.previousWeek ?? "",
    source: "snapshot",
    notice: null,
    liveByCategory: {},
    fetchedAt: SNAPSHOT.generatedAt,
  });
}

export function getSnapshotItem(category: string, slug: string): CatalogItem | null {
  const cat = getSnapshotCatalog().categories.find((c) => c.key === category);
  if (!cat) return null;
  return cat.items.find((i) => i.slug === slug) ?? null;
}

interface RankingsResponse {
  week_start?: string;
  previous_week?: string;
  total?: number;
  rankings?: { id: string; slug: string; name: string; rank: number; score: number; previous_rank: number | null }[];
}
interface MatrixResponse {
  week_start?: string;
  window?: { from_week?: string; to_week?: string };
  surfaces?: { model_id: string; name: string; role: string; weight: number }[];
  rows?: {
    slug: string;
    rank: number | null;
    cells?: { model_id: string; trials: number; mentions: number }[];
    total?: { trials: number; mentions: number };
  }[];
}

const LIVE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 2600;
let memo: { exp: number; data: RoomCatalog } | null = null;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("GenRank API 응답 지연(타임아웃)")), ms);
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

export function resetCatalogMemo(): void {
  memo = null;
}

/**
 * 실시간 GenRank API v2 시도 → rankings 실패한 카테고리는 스냅샷으로 폴백.
 * matrix(모델별 언급 편차)는 실패해도 rankings 실시간 상태를 해치지 않는다(스냅샷 matrix 폴백).
 * ROOM_CATALOG_MODE=snapshot 이면 API 호출 없이 스냅샷만 사용한다(테스트·오프라인용).
 */
export async function getRoomCatalog(): Promise<RoomCatalog> {
  if (memo && memo.exp > Date.now()) return memo.data;
  const mode = (process.env.ROOM_CATALOG_MODE ?? "").toLowerCase();
  const hasKey = Boolean(process.env.GENRANK_API_KEY && process.env.GENRANK_API_KEY.trim());
  if (mode === "snapshot" || !hasKey) {
    const data = getSnapshotCatalog();
    data.notice = hasKey
      ? null
      : "서버에 GENRANK_API_KEY가 설정되지 않아 실측 스냅샷(2026-52주)으로 표시 중입니다.";
    memo = { exp: Date.now() + 30 * 1000, data };
    return data;
  }

  const errors: string[] = [];
  const settled = await Promise.all(
    CATEGORIES.map(async (c) => {
      try {
        const rankP = withTimeout(
          genrankGet<RankingsResponse>(`/categories/${c.key}/rankings`, { language: "ko", limit: 50 }, { ttlMs: LIVE_TTL_MS }),
          FETCH_TIMEOUT_MS,
        );
        const matrixP = withTimeout(
          genrankGet<MatrixResponse>(`/categories/${c.key}/matrix`, { language: "ko", limit: 50 }, { ttlMs: LIVE_TTL_MS }),
          FETCH_TIMEOUT_MS,
        ).catch(() => null);
        const [res, mx] = await Promise.all([rankP, matrixP]);
        if (!res || !Array.isArray(res.rankings)) throw new Error("빈 응답");
        return { key: c.key, res, mx };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        errors.push(`${c.name}: ${msg}`);
        return { key: c.key, res: null, mx: null };
      }
    }),
  );

  const liveByCategory: Record<
    string,
    {
      weekStart: string;
      previousWeek: string;
      total: number;
      rankings: NonNullable<RankingsResponse["rankings"]>;
      matrix: {
        cellsBySlug: Record<string, { trials: number; mentions: number; cells: { modelId: string; modelName: string; trials: number; mentions: number }[] }>;
        surfaces: CatalogSurface[];
        window: { fromWeek: string | null; toWeek: string | null } | null;
      } | null;
    } | null
  > = {};
  let liveWeek: string | null = null;
  let livePrevWeek: string | null = null;
  let liveCount = 0;
  for (const s of settled) {
    if (s.res) {
      liveCount++;
      const wk = s.res.week_start ?? SNAPSHOT.weekStart;
      const pw = s.res.previous_week ?? "";
      if (!liveWeek) liveWeek = wk;
      if (!livePrevWeek && pw) livePrevWeek = pw;
      let matrix: NonNullable<(typeof liveByCategory)[string]>["matrix"] = null;
      if (s.mx && Array.isArray(s.mx.rows) && Array.isArray(s.mx.surfaces)) {
        const modelName = Object.fromEntries(s.mx.surfaces.map((sf) => [sf.model_id, sf.name]));
        const cellsBySlug: Record<string, { trials: number; mentions: number; cells: { modelId: string; modelName: string; trials: number; mentions: number }[] }> = {};
        for (const row of s.mx.rows) {
          if (!row || !Array.isArray(row.cells)) continue;
          cellsBySlug[row.slug] = {
            trials: row.total?.trials ?? row.cells.reduce((acc, cell) => acc + cell.trials, 0),
            mentions: row.total?.mentions ?? row.cells.reduce((acc, cell) => acc + cell.mentions, 0),
            cells: row.cells.map((cell) => ({
              modelId: cell.model_id,
              modelName: modelName[cell.model_id] ?? cell.model_id,
              trials: cell.trials,
              mentions: cell.mentions,
            })),
          };
        }
        matrix = {
          cellsBySlug,
          surfaces: s.mx.surfaces.map((sf) => ({ modelId: sf.model_id, name: sf.name, role: sf.role, weight: sf.weight })),
          window: { fromWeek: s.mx.window?.from_week ?? null, toWeek: s.mx.window?.to_week ?? null },
        };
      }
      liveByCategory[s.key] = { weekStart: wk, previousWeek: pw, total: s.res.total ?? 0, rankings: s.res.rankings ?? [], matrix };
    } else {
      liveByCategory[s.key] = null;
    }
  }

  const source: CatalogSource = liveCount === 0 ? "snapshot" : liveCount === CATEGORIES.length ? "live" : "mixed";
  let notice: string | null = null;
  if (liveCount === 0) {
    const e0 = errors[0] ?? "원인 미상";
    notice = `GenRank API v2 실시간 응답을 받지 못해 2026-52주 실측 스냅샷으로 표시 중입니다. (${e0.length > 120 ? e0.slice(0, 120) + "…" : e0})`;
  } else if (liveCount < CATEGORIES.length) {
    notice = `일부 카테고리(${CATEGORIES.length - liveCount}개)는 GenRank API v2 실시간 응답이 지연되어 2026-52주 실측 스냅샷으로 표시합니다.`;
  }

  const data = buildCatalog({
    weekStart: liveWeek ?? SNAPSHOT.weekStart,
    previousWeek: livePrevWeek ?? SNAPSHOT.previousWeek ?? "",
    source,
    notice,
    liveByCategory,
    fetchedAt: new Date().toISOString(),
  });
  memo = { exp: Date.now() + (source === "snapshot" ? 30 * 1000 : LIVE_TTL_MS), data };
  return data;
}

export function itemCatalogPath(category: string, slug: string): string {
  return `/item/${category}/${encodeURIComponent(slug)}`;
}

export const ALL_ITEM_PARAMS = ITEMS.map((i) => ({ category: i.category, slug: i.slug }));
export const ALL_CATEGORY_KEYS = CATEGORIES.map((c) => c.key);
export const SNAPSHOT_ITEM_NAMES: Record<string, string> = Object.fromEntries(
  Object.values(SNAPSHOT.categories).flatMap((c) => Object.values(c.items).map((it) => [it.slug, it.name] as const)),
);
export { ITEM_BY_SLUG };
