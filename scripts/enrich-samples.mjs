#!/usr/bin/env node
/**
 * 예시 스냅샷 보강 — 이미 저장된 4개 업종 스냅샷에 다음을 추가한다.
 *   1) topBrandOverview  : GET /entities/{1위 slug}/overview?language=ko
 *   2) runnerUpOverview  : GET /entities/{2위 slug}/overview?language=ko
 *   3) questionDigests   : GET /questions/{활성 질문 slug}/results?language=ko 를 6개 AI 답변별로 요약
 *      (각 모델이 언급한 브랜드 · 인용한 도메인/페이지 제목 · 답변 발췌 170자)
 *
 * 무료 키 한도(분당 10회)를 지키려고 호출 사이에 6.5초를 둔다.
 * GENRANK_API_KEY 는 환경변수에서만 읽고 파일에 쓰지 않는다.
 *
 * 실행: GENRANK_API_KEY=... node scripts/enrich-samples.mjs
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
const DIR = path.resolve(__dirname, "../src/data/samples");
const GAP_MS = Number(process.env.CAPTURE_GAP_MS ?? 6500);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(pathname, params = {}) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const url = new URL(BASE + pathname);
    url.searchParams.set("language", "ko");
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) {
      console.log(`  ${res.status} on ${pathname} — waiting 62s`);
      await sleep(62000);
      continue;
    }
    const body = await res.json();
    if (!res.ok) throw new Error(`${pathname} ${res.status}: ${JSON.stringify(body)}`);
    return body;
  }
  throw new Error(`${pathname}: retries exhausted`);
}

function stripMarkdown(text) {
  return String(text ?? "")
    .replace(/\*\*/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^[-*•]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function digestQuestion(results, capturedAt) {
  const modelName = new Map((results.models ?? []).map((m) => [m.model_id, m.name]));
  const slug = results.question?.slug ?? "";
  return {
    slug,
    text: results.question?.text ?? "",
    weekStart: results.week_start ?? results.meta?.week_start ?? null,
    capturedAt,
    responses: (results.responses ?? []).map((r) => {
      const seen = new Set();
      const citations = [];
      for (const c of r.citations ?? []) {
        if (!c?.domain || seen.has(c.domain)) continue;
        seen.add(c.domain);
        citations.push({ domain: c.domain, title: c.title ?? null, url: c.url ?? null, type: c.type ?? null });
        if (citations.length >= 4) break;
      }
      return {
        model_id: r.model_id,
        modelName: modelName.get(r.model_id) ?? r.model_id,
        status: r.status ?? "ok",
        entityNames: (r.entities ?? []).slice(0, 8).map((e) => e.name).filter(Boolean),
        entityCount: (r.entities ?? []).length,
        citations,
        citationCount: (r.citations ?? []).length,
        excerpt: stripMarkdown(r.response_text).slice(0, 170),
      };
    }),
  };
}

async function main() {
  const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json"));
  let calls = 0;
  const call = async (pathname, params) => {
    if (calls > 0) await sleep(GAP_MS);
    calls += 1;
    return api(pathname, params);
  };

  for (const file of files) {
    const full = path.join(DIR, file);
    const bundle = JSON.parse(await fs.readFile(full, "utf8"));
    const capturedAt = new Date().toISOString();
    const top1 = bundle.rankings?.rankings?.[0];
    const top2 = bundle.rankings?.rankings?.[1];
    if (!top1) {
      console.log(`skip ${file}: no rankings`);
      continue;
    }
    console.log(`Enriching ${file} (1위 ${top1.name} / 2위 ${top2?.name ?? "–"})…`);
    bundle.topBrandOverview = await call(`/entities/${encodeURIComponent(top1.slug)}/overview`);
    console.log(`  topBrandOverview ← ${bundle.topBrandOverview?.entity?.name} (questions ${bundle.topBrandOverview?.questions?.length ?? 0})`);
    if (top2) {
      bundle.runnerUpOverview = await call(`/entities/${encodeURIComponent(top2.slug)}/overview`);
      console.log(`  runnerUpOverview ← ${bundle.runnerUpOverview?.entity?.name}`);
    }
    const active = (bundle.questions?.questions ?? []).filter((q) => q.status === "active").slice(0, 2);
    bundle.questionDigests = [];
    for (const q of active) {
      const results = await call(`/questions/${encodeURIComponent(q.slug)}/results`);
      const digest = digestQuestion(results, capturedAt);
      bundle.questionDigests.push(digest);
      console.log(`  questionDigest ← ${q.slug} (responses ${digest.responses.length})`);
    }
    bundle.enrichedAt = capturedAt;
    await fs.writeFile(full, JSON.stringify(bundle) + "\n");
  }
  console.log(`Done. ${calls} API calls.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
