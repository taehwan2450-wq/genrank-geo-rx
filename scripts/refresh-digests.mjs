#!/usr/bin/env node
/**
 * 예시 스냅샷 질문 요약 최신화 (v8)
 *  - 4개 예시 업종의 GenRank 활성 질문 전체(최대 6개)에 대해 GET /questions/{slug}/results?language=ko 를 다시 받아
 *    questionDigests 를 모델별 요약으로 교체한다.
 *  - 발췌(excerpt)를 320자로 늘려 블라인드 퀴즈의 근거 원문으로 쓴다.
 *  - 이전 버전(v7)의 2개 질문 요약에 있던 질문은 그대로 새 응답으로 대체된다.
 * GENRANK_API_KEY 는 환경변수에서만 읽고 파일에 쓰지 않는다.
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
const GAP_MS = Number(process.env.CAPTURE_GAP_MS ?? 2200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(pathname, params = {}) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const url = new URL(BASE + pathname);
    url.searchParams.set("language", "ko");
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) {
      console.log(`  ${res.status} on ${pathname} — waiting 30s`);
      await sleep(30000);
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
        excerpt: stripMarkdown(r.response_text).slice(0, 320),
      };
    }),
  };
}

async function main() {
  const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json")).sort();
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
    const active = (bundle.questions?.questions ?? []).filter((q) => q.status === "active").slice(0, 6);
    if (active.length === 0) continue;
    console.log(`Refreshing ${file}: ${active.length} active questions`);
    const digests = [];
    for (const q of active) {
      try {
        const results = await call(`/questions/${encodeURIComponent(q.slug)}/results`);
        const digest = digestQuestion(results, capturedAt);
        if (digest.responses.length > 0) digests.push(digest);
        console.log(`  ${q.slug} ← ${digest.responses.length} responses`);
      } catch (error) {
        console.log(`  ${q.slug} FAILED ${String(error).slice(0, 120)}`);
      }
    }
    if (digests.length > 0) {
      bundle.questionDigests = digests;
      bundle.enrichedAt = capturedAt;
      await fs.writeFile(full, JSON.stringify(bundle) + "\n");
    }
  }
  console.log(`Done. ${calls} API calls.`);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
