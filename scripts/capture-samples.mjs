#!/usr/bin/env node
/**
 * 예시 업종 4개의 GenRank API v2 응답을 스냅샷으로 저장한다.
 * - 무료 API 키(분당 10회) 한도 안에서 동작하도록 호출 사이에 6.5초 간격을 둔다.
 * - GENRANK_API_KEY 는 환경변수에서만 읽고 파일에 쓰지 않는다.
 *
 * 실행: GENRANK_API_KEY=... node scripts/capture-samples.mjs
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://www.genrank.com/api/v2";
const KEY = process.env.GENRANK_API_KEY;
if (!KEY) {
  console.error("GENRANK_API_KEY 환경변수가 필요합니다.");
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../src/data/samples");

const SAMPLES = [
  { key: "services-restaurant-brands", brand: "버거공방" },
  { key: "services-health-dental", brand: "미소플러스치과" },
  { key: "places-study-cafes", brand: "포커스스터디카페" },
  { key: "software-ecommerce-platforms", brand: "셀러허브스토어" },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const GAP_MS = Number(process.env.CAPTURE_GAP_MS ?? 6500);

async function api(pathname, params = {}) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const url = new URL(BASE + pathname);
    url.searchParams.set("language", "ko");
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" },
    });
    if (res.status === 429) {
      console.log(`  429 rate limited on ${pathname} — waiting 62s`);
      await sleep(62000);
      continue;
    }
    const body = await res.json();
    if (!res.ok) throw new Error(`${pathname} ${res.status}: ${JSON.stringify(body)}`);
    return body;
  }
  throw new Error(`${pathname}: rate limit retries exhausted`);
}

function norm(v) {
  return v.toLowerCase().normalize("NFKC").replace(/[\s()[\]{}·・._\-/,&+]/g, "");
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  let calls = 0;
  const call = async (pathname, params) => {
    if (calls > 0) await sleep(GAP_MS);
    calls += 1;
    return api(pathname, params);
  };

  for (const sample of SAMPLES) {
    const { key, brand } = sample;
    console.log(`Capturing ${key} (sample brand: ${brand})…`);
    const rankings = await call(`/categories/${key}/rankings`, { limit: 20 });
    const matrix = await call(`/categories/${key}/matrix`, { limit: 10 });
    const citations = await call(`/categories/${key}/citations`, { limit: 20, urls: 3 });
    const graph = await call(`/categories/${key}/graph`, { nodes: 50, domains: 10, min_answers: 2 });
    const questions = await call(`/categories/${key}/questions`, { limit: 12 });
    const entitySearch = await call("/entities/search", { q: brand, limit: 5 });

    const clash = (entitySearch.entities ?? []).find(
      (e) => norm(e.name) === norm(brand) || (e.match?.kind ?? "") === "exact",
    );
    if (clash) {
      console.warn(`  ⚠ sample brand "${brand}" matched entity "${clash.name}" — pick another sample brand!`);
    }

    const bundle = {
      capturedAt: new Date().toISOString(),
      categoryKey: key,
      categoryName: rankings.category?.name_ko ?? key,
      sampleBrand: brand,
      rankings,
      matrix,
      citations,
      graph,
      questions,
      sampleBrandEntitySearch: entitySearch,
    };
    await fs.writeFile(path.join(OUT_DIR, `${key}.json`), JSON.stringify(bundle));
    console.log(`  saved ${key}.json (${rankings.category?.name_ko}, 1위 ${rankings.rankings?.[0]?.name})`);
  }
  console.log(`Done. ${calls} API calls.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
