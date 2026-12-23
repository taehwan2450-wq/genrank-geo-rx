#!/usr/bin/env node
/**
 * GenRank API v2 순위 저장본 갱신 스크립트 (주 1회 수동/크론 실행용).
 *
 *   GENRANK_API_KEY=... node scripts/refresh-rankings.mjs
 *
 * 호출: GET https://www.genrank.com/api/v2/categories/{key}/rankings?language=ko&limit=50
 *      (대형 가전 products-home-appliances-major · TV products-electronics-tvs)
 * 결과를 src/data/rankings-snapshot.json 에 같은 형식으로 저장한다.
 * API가 실패(한도 초과·오류)하면 기존 저장본을 그대로 두고 종료 코드 0으로 조용히 끝낸다.
 * 키는 환경변수에서만 읽고 출력하지 않는다.
 */
import fs from "node:fs";
import path from "node:path";

const API = "https://www.genrank.com/api/v2";
const OUT = path.resolve(process.cwd(), "src/data/rankings-snapshot.json");

const ITEMS = {
  "lg-트롬-오브제컬렉션-워시콤보": { category: "products-home-appliances-major", categoryLabel: "대형 가전", displayName: "LG 트롬 워시콤보" },
  "lg-b182w13": { category: "products-home-appliances-major", categoryLabel: "대형 가전", displayName: "LG B182W13" },
  "samsung-s95h-oled": { category: "products-electronics-tvs", categoryLabel: "TV", displayName: "삼성 S95H 65형" },
};
const CATEGORY_KEYS = ["products-home-appliances-major", "products-electronics-tvs"];

const key = (process.env.GENRANK_API_KEY || "").trim();
if (!key) {
  console.error("GENRANK_API_KEY is not set — keeping saved snapshot.");
  process.exit(0);
}

const r1 = (x) => Math.round(Number(x) * 10) / 10;

async function getRankings(categoryKey) {
  const url = `${API}/categories/${categoryKey}/rankings?language=ko&limit=50`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (!body || !Array.isArray(body.rankings)) throw new Error("empty rankings");
  return body;
}

try {
  const responses = await Promise.all(CATEGORY_KEYS.map((k) => getRankings(k)));
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : null;

  const categories = {};
  const rankingsByCat = {};
  let weekStart = null;
  let previousWeek = null;
  responses.forEach((res, idx) => {
    const catKey = CATEGORY_KEYS[idx];
    rankingsByCat[catKey] = res.rankings;
    if (!weekStart && res.week_start) weekStart = res.week_start;
    if (!previousWeek && res.previous_week) previousWeek = res.previous_week;
  });

  const items = {};
  for (const [slug, meta] of Object.entries(ITEMS)) {
    const row = (rankingsByCat[meta.category] || []).find((r) => r.slug === slug);
    if (!row) {
      console.error(`missing slug ${slug} — keeping saved snapshot.`);
      process.exit(0);
    }
    items[slug] = {
      slug,
      name: meta.displayName,
      genrankName: row.name ?? null,
      category: meta.category,
      categoryLabel: meta.categoryLabel,
      rank: row.rank,
      score: r1(row.score),
      previousRank: typeof row.previous_rank === "number" ? row.previous_rank : null,
    };
  }
  responses.forEach((res, idx) => {
    const catKey = CATEGORY_KEYS[idx];
    categories[catKey] = {
      key: catKey,
      label: ITEMS[Object.keys(ITEMS).find((s) => ITEMS[s].category === catKey)].categoryLabel,
      total: res.total ?? null,
      weekStart: res.week_start ?? null,
      previousWeek: res.previous_week ?? null,
    };
  });

  if (!weekStart) throw new Error("week_start missing");
  if (prev && prev.weekStart && weekStart < prev.weekStart) {
    console.error(`week ${weekStart} is older than saved ${prev.weekStart} — keeping saved snapshot.`);
    process.exit(0);
  }

  const out = {
    generatedAt: new Date().toISOString(),
    weekStart,
    previousWeek,
    source: "GenRank API v2 GET /categories/{key}/rankings?language=ko&limit=50",
    note: "scripts/refresh-rankings.mjs 가 GenRank API v2에서 받아 저장한 주간 스냅샷.",
    categories,
    items,
  };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
  console.log(`updated ${path.relative(process.cwd(), OUT)} — week ${weekStart}, ` + Object.values(items).map((i) => `${i.slug}=${i.rank}위`).join(", "));
} catch (e) {
  console.error(`refresh skipped (${e instanceof Error ? e.message : String(e)}) — keeping saved snapshot.`);
  process.exit(0);
}
