/**
 * door-check 순위·측정 주 로더 (서버 전용).
 *
 * - 순위와 측정 주는 GenRank API v2
 *   `GET /categories/{key}/rankings?language=ko&limit=50` 에서 받는다.
 * - 주 1회 갱신: `'use cache'` + `cacheLife({ revalidate: 7일 })` + `cacheTag('door-rankings')`.
 *   `/api/rankings/refresh`(Vercel Cron 주 1회, vercel.json)가 태그를 무효화하면 다음 요청에서 다시 읽는다.
 * - API 호출이 실패하거나(한도 초과·지연·키 없음) 값이 비면 `src/data/rankings-snapshot.json`
 *   저장본과 그 측정 주를 조용히 보여 준다. 방문자에게 오류/한도 초과 배너를 띄우지 않는다.
 * - GENRANK_API_KEY 는 이 서버 모듈에서 process.env 로만 읽으며 클라이언트로 전달하지 않는다.
 */

import { cacheLife, cacheTag } from "next/cache";
import doorDataJson from "@/data/door-check-data.json";
import snapshotJson from "@/data/rankings-snapshot.json";
import { genrankGet } from "./genrank";
import { measurementWeek } from "./week";

export const DOOR_RANKINGS_TAG = "door-rankings";
/** 주 1회 갱신 (초) */
export const DOOR_RANKINGS_REVALIDATE_SECONDS = 7 * 24 * 60 * 60;

interface RankingItemSnapshot {
  slug: string;
  name: string;
  genrankName?: string | null;
  category: string;
  categoryLabel: string;
  rank: number;
  score: number;
  previousRank: number | null;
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

interface DoorAnswersJson {
  meta: { answersOk: number; answersTotal: number; questions: number; periodStart: string; periodEnd: string };
  passage: {
    headline: number;
    widthOnly: number;
    widthTerms: Record<string, number>;
    banip: number;
    listSixUnion: number;
    strictTongro: number;
  };
  doorOpen: number;
  products: Record<string, { id: string; name: string; mentions: number; withSizeNear: number }>;
}

const SNAPSHOT = snapshotJson as unknown as RankingsSnapshot;
export const DOOR_DATA = doorDataJson as unknown as DoorAnswersJson;

/** 첫 화면 제품 3종의 도면 치수(제조사 공식 스펙, cm) — 통과 계산 전용 */
const BASE_ITEMS = [
  { id: "washer", name: "LG 트롬 워시콤보", kind: "세탁건조기", w: 70, d: 83, slug: "lg-트롬-오브제컬렉션-워시콤보", cat: "대형 가전" },
  { id: "fridge", name: "LG B182W13", kind: "냉장고", w: 55.5, d: 58.5, slug: "lg-b182w13", cat: "대형 가전" },
  { id: "tv", name: "삼성 S95H 65형", kind: "TV, 스탠드 포함", w: 150.9, d: 25.7, slug: "samsung-s95h-oled", cat: "TV" },
] as const;

export interface DoorItem {
  id: string;
  name: string;
  kind: string;
  w: number;
  d: number;
  slug: string;
  cat: string;
  rank: number;
  score: number | null;
  previousRank: number | null;
  /** 이 제품이 나온 AI 답변 수 (answers.jsonl 3,496편 재검증) */
  all: number;
  /** 이름 ±200자 안에 cm·mm 수치가 함께 나온 답변 수 */
  cm: number;
  /** GenRank 항목 원문 https://www.genrank.com/ko-kr/e/{slug} */
  entityUrl: string;
}

export interface DoorRankings {
  weekStart: string;
  weekShort: string;
  weekFull: string;
  weekRange: string;
  generatedAt: string;
  /** live = 이번 요청에서 GenRank API 응답을 받음, snapshot = 저장본 */
  source: "live" | "snapshot";
  items: DoorItem[];
}

interface RankingsResponse {
  week_start?: string;
  previous_week?: string;
  total?: number;
  rankings?: { slug: string; name: string; rank: number; score: number; previous_rank?: number | null }[];
}

function entityUrl(slug: string): string {
  return `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
}

function r1(n: number): number {
  return Math.round(n * 10) / 10;
}

function assemble(weekStartRaw: string, liveItems: Record<string, { rank: number; score: number; previousRank: number | null }> | null): DoorRankings {
  const wk = measurementWeek(weekStartRaw);
  const items: DoorItem[] = BASE_ITEMS.map((base) => {
    const snap = SNAPSHOT.items[base.slug];
    const live = liveItems?.[base.slug] ?? null;
    const ans = DOOR_DATA.products[base.slug];
    return {
      id: base.id,
      name: base.name,
      kind: base.kind,
      w: base.w,
      d: base.d,
      slug: base.slug,
      cat: base.cat,
      rank: live?.rank ?? snap?.rank ?? 0,
      score: live?.score ?? snap?.score ?? null,
      previousRank: live?.previousRank ?? snap?.previousRank ?? null,
      all: ans?.mentions ?? 0,
      cm: ans?.withSizeNear ?? 0,
      entityUrl: entityUrl(base.slug),
    };
  });
  return {
    weekStart: wk?.weekStart ?? weekStartRaw,
    weekShort: wk?.short ?? weekStartRaw,
    weekFull: wk?.full ?? `GenRank 측정 주차 (${weekStartRaw})`,
    weekRange: wk?.rangeLabel ?? "",
    generatedAt: SNAPSHOT.generatedAt,
    source: liveItems ? "live" : "snapshot",
    items,
  };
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

const CATEGORY_KEYS = ["products-home-appliances-major", "products-electronics-tvs"] as const;
const LIVE_TIMEOUT_MS = 3000;

/** 저장본만으로 만든 순위 (동기 — 테스트·프리뷰 폴백용) */
export function getSnapshotDoorRankings(): DoorRankings {
  return assemble(SNAPSHOT.weekStart, null);
}

/**
 * 주 1회 캐시되는 순위 로더. API 실패는 조용히 저장본으로 폴백한다(방문자에게 오류 배너 없음).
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

  try {
    const responses = await Promise.all(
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

    const liveItems: Record<string, { rank: number; score: number; previousRank: number | null }> = {};
    let liveWeek: string | null = null;
    for (const res of responses) {
      if (!res || !Array.isArray(res.rankings)) continue;
      if (res.week_start && /^\d{4}-\d{2}-\d{2}$/.test(res.week_start) && !liveWeek) liveWeek = res.week_start;
      for (const row of res.rankings) {
        if (!(row.slug in SNAPSHOT.items)) continue;
        if (typeof row.rank !== "number" || typeof row.score !== "number") continue;
        liveItems[row.slug] = {
          rank: row.rank,
          score: r1(row.score),
          previousRank: typeof row.previous_rank === "number" ? row.previous_rank : null,
        };
      }
    }

    // 세 제품 모두 이번 응답에서 확인되고, 주차가 저장본보다 새로울 때만 실시간 값을 쓴다.
    const allFound = BASE_ITEMS.every((b) => b.slug in liveItems);
    const freshWeek = liveWeek && liveWeek >= SNAPSHOT.weekStart ? liveWeek : null;
    if (allFound && freshWeek) {
      return assemble(freshWeek, liveItems);
    }
    return getSnapshotDoorRankings();
  } catch {
    // 한도 초과(429)·키 오류·타임아웃 등: 조용히 저장본으로 표시
    return getSnapshotDoorRankings();
  }
}
