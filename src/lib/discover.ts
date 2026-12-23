/**
 * v13.2 「GenRank 데이터 발굴」 — 순수 계산 (서버 SSR·클라이언트 공용, DOM/환경 의존 없음).
 * - 모든 순위·점수·전주 순위·AI 모델별 언급 수·카테고리 1위 격차는 GenRank API v2 실측 응답(catalog)에서만 나온다.
 * - 배치 적합성(부족 cm)은 제조사 공식 치수(치수 출처 표)를 쓰는 geometry.ts 순수 기하 계산이다.
 * - 두 출처를 섞어 표기하지 않도록 문구에서 명시적으로 분리한다.
 */

import {
  ITEM_BY_SLUG,
  PRESETS,
  PRESET_ORDER,
  type RoomConfig,
  type RoomPreset,
} from "./catalog-specs";
import type { CatalogItem, RoomCatalog } from "./catalog";
import {
  backGap,
  clamp,
  clampDoorPos,
  evaluateRoom,
  frontVector,
  itemRect,
  round1,
  sectorIntersectsRect,
  windowBandRect,
  type FitResult,
  type PlacedItem,
} from "./geometry";

function fmt1(n: number): string {
  return Number.isInteger(n) ? String(n) : (Math.round(n * 10) / 10).toFixed(1);
}

function deltaText(delta: number | null): string {
  if (delta === null) return "전주 순위 없음";
  if (delta === 0) return "전주 대비 변동 없음";
  return `전주 대비 ${delta > 0 ? "+" : ""}${delta}계단`;
}

export function roomPyeong(room: Pick<RoomConfig, "w" | "h">): number {
  return Math.round(((room.w * room.h) / 10000 / 3.305785) * 10) / 10;
}

export function roomLabel(room: Pick<RoomConfig, "w" | "h">): string {
  for (const id of PRESET_ORDER) {
    const p = PRESETS[id];
    if (p.w === room.w && p.h === room.h) return p.name;
  }
  return `${room.w}×${room.h}cm`;
}

/* ───────────────────────── 배치 부족 cm 계산 ───────────────────────── */

export interface Deficit {
  kind: "doorArc" | "frontClear" | "backClear" | "overlap" | "corridor";
  label: string;
  deficitCm: number;
}

function rayStepHit(
  px: number,
  py: number,
  fx: number,
  fy: number,
  r: { x: number; y: number; w: number; d: number },
  maxDist: number,
): number | null {
  // 1cm 간격 표본으로 정면 방향 첫 충돌 거리 (최대 60cm — frontClear 최댓값)
  for (let d = 1; d <= maxDist; d++) {
    const x = px + fx * d;
    const y = py + fy * d;
    if (x >= r.x - 0.01 && x <= r.x + r.w + 0.01 && y >= r.y - 0.01 && y <= r.y + r.d + 0.01) return d;
  }
  return null;
}

/** 정면 개폐 여유 방향으로 실제 비어 있는 깊이(cm) — 벽·다른 물건에 막히는 지점까지 */
export function frontFreeDepth(room: RoomConfig, placed: PlacedItem[], p: PlacedItem, cap: number): number {
  const f = frontVector(p.rot);
  const samples = 5;
  let worst = cap;
  for (let i = 0; i < samples; i++) {
    const t = (i + 0.5) / samples;
    const px = p.x + (f.x !== 0 ? (f.x > 0 ? p.w : 0) : p.w * t);
    const py = p.y + (f.y !== 0 ? (f.y > 0 ? p.d : 0) : p.d * t);
    let hit = cap;
    if (f.x === 1) hit = Math.min(hit, room.w - (p.x + p.w));
    else if (f.x === -1) hit = Math.min(hit, p.x);
    else if (f.y === 1) hit = Math.min(hit, room.h - (p.y + p.d));
    else hit = Math.min(hit, p.y);
    for (const q of placed) {
      if (q.slug === p.slug) continue;
      const h = rayStepHit(px, py, f.x, f.y, itemRect(q), cap);
      if (h !== null && h < hit) hit = h;
    }
    if (hit < worst) worst = hit;
  }
  return round1(Math.max(0, worst));
}

function distPointToRect(px: number, py: number, r: { x: number; y: number; w: number; d: number }): number {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.d));
  return Math.hypot(dx, dy);
}

function overlapShortfall(placed: PlacedItem[], p: PlacedItem): number {
  const a = itemRect(p);
  let worst = 0;
  for (const q of placed) {
    if (q.slug === p.slug) continue;
    const b = itemRect(q);
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w);
    const y2 = Math.min(a.y + a.d, b.y + b.d);
    const ow = x2 - x1;
    const od = y2 - y1;
    if (ow > 0.01 && od > 0.01) worst = Math.max(worst, round1(Math.min(ow, od)));
  }
  return worst;
}

/** 이 물건이 이 방에서 부족한 cm (문 열림 반경·전면/배면 여유·겹침) — 기하 계산값만 사용 */
export function itemDeficits(room: RoomConfig, placed: PlacedItem[], fit: FitResult, slug: string): Deficit[] {
  const p = placed.find((q) => q.slug === slug);
  if (!p) return [];
  const spec = ITEM_BY_SLUG[slug];
  const mine = fit.violations.filter((v) => v.slugs.includes(slug));
  const has = (kind: string) => mine.some((v) => v.kind === kind);
  const out: Deficit[] = [];

  if (has("doorArc")) {
    const s = fit.doorSector;
    const dist = distPointToRect(s.hinge.x, s.hinge.y, itemRect(p));
    const deficit = dist <= 0.01 ? s.width : Math.max(0, round1(s.width - dist));
    out.push({ kind: "doorArc", label: `현관문 90° 열림 반경 ${s.width}cm`, deficitCm: deficit });
  }
  if (spec && spec.frontClear > 0 && has("frontClear")) {
    const free = frontFreeDepth(room, placed, p, spec.frontClear);
    out.push({
      kind: "frontClear",
      label: `${spec.frontLabel} (실제 확보 ${fmt1(free)}cm)`,
      deficitCm: round1(Math.max(0, spec.frontClear - free)),
    });
  }
  if (spec && spec.backClear > 0 && has("backClear")) {
    const gap = round1(Math.max(0, backGap(room, p)));
    out.push({
      kind: "backClear",
      label: `${spec.backLabel} (실제 ${fmt1(gap)}cm)`,
      deficitCm: round1(Math.max(0, spec.backClear - gap)),
    });
  }
  if (has("overlap")) {
    const ov = overlapShortfall(placed, p);
    out.push({ kind: "overlap", label: "다른 물건과 겹침", deficitCm: ov });
  }
  return out;
}

/* ───────────────────────── 1클릭 대체 모델 ───────────────────────── */

export interface DiscoveryAlt {
  fromSlug: string;
  fromName: string;
  fromRank: number;
  fromDelta: number | null;
  toSlug: string;
  toName: string;
  toRank: number;
  toPrevRank: number | null;
  toDelta: number | null;
  /** to.rank − from.rank (음수 = 더 높은 순위로 교체) */
  rankDiff: number;
  placement: PlacedItem;
  line: string;
  categoryName: string;
}

function cheapBlocked(
  room: RoomConfig,
  others: PlacedItem[],
  rect: { x: number; y: number; w: number; d: number },
  sector: FitResult["doorSector"],
): boolean {
  if (rect.x < 0 || rect.y < 0 || rect.x + rect.w > room.w + 0.01 || rect.y + rect.d > room.h + 0.01) return true;
  for (const q of others) {
    const a = itemRect(q);
    if (rect.x < a.x + a.w - 0.01 && rect.x + rect.w > a.x + 0.01 && rect.y < a.y + a.d - 0.01 && rect.y + rect.d > a.y + 0.01) return true;
  }
  if (sector.swing === "in" && sectorIntersectsRect(sector, rect)) return true;
  const wb = windowBandRect(room);
  if (wb && rect.x < wb.x + wb.w - 0.01 && rect.x + rect.w > wb.x + 0.01 && rect.y < wb.y + wb.d - 0.01 && rect.y + rect.d > wb.y + 0.01) return true;
  return false;
}

/** 이 방에서 전체 판정이 "통과: 입주 가능"이 되는 첫 배치를 찾는다 (원래 자리 우선 → 20cm 격자, 회전 0/90) */
function findPassingPlacement(
  roomIn: RoomConfig,
  others: PlacedItem[],
  item: CatalogItem,
  original: PlacedItem | null,
  maxEvals = 40,
): PlacedItem | null {
  const room = clampDoorPos(roomIn);
  const sector = evaluateRoom(room, others).doorSector;
  let evals = 0;
  const tryPlace = (x: number, y: number, rot: number, w: number, d: number): PlacedItem | null => {
    const cand: PlacedItem = {
      slug: item.slug,
      x: clamp(Math.round(x), 0, Math.max(0, room.w - w)),
      y: clamp(Math.round(y), 0, Math.max(0, room.h - d)),
      rot,
      w,
      d,
    };
    evals++;
    const fit = evaluateRoom(room, [...others, cand]);
    return fit.verdict === "pass" && fit.itemStatus[item.slug] === "ok" ? cand : null;
  };

  if (original) {
    const rot = original.rot;
    const swap = rot % 180 === 90;
    const w = swap ? item.d : item.w;
    const d = swap ? item.w : item.d;
    if (!cheapBlocked(room, others, { x: original.x, y: original.y, w, d }, sector)) {
      const hit = tryPlace(original.x, original.y, rot, w, d);
      if (hit) return hit;
    }
  }
  for (const rot of [0, 90, 180, 270]) {
    const swap = rot % 180 === 90;
    const w = swap ? item.d : item.w;
    const d = swap ? item.w : item.d;
    for (let y = 10; y <= room.h - d - 10 + 0.01; y += 20) {
      for (let x = 10; x <= room.w - w - 10 + 0.01; x += 20) {
        if (evals >= maxEvals) return null;
        if (cheapBlocked(room, others, { x, y, w, d }, sector)) continue;
        const hit = tryPlace(x, y, rot, w, d);
        if (hit) return hit;
      }
    }
  }
  return null;
}

export function findAlternatives(roomIn: RoomConfig, placed: PlacedItem[], fit: FitResult, catalog: RoomCatalog): DiscoveryAlt[] {
  const room = clampDoorPos(roomIn);
  const out: DiscoveryAlt[] = [];
  const problem = placed
    .filter((p) => (fit.itemStatus[p.slug] ?? "ok") !== "ok")
    .sort((a, b) => (catalog.bySlug[a.slug]?.rank ?? 999) - (catalog.bySlug[b.slug]?.rank ?? 999));
  for (const p of problem) {
    const fromItem = catalog.bySlug[p.slug];
    if (!fromItem) continue;
    const cat = catalog.categories.find((c) => c.key === fromItem.category);
    if (!cat) continue;
    const others = placed.filter((q) => q.slug !== p.slug);
    const cands: DiscoveryAlt[] = [];
    for (const cand of cat.items) {
      if (cand.slug === p.slug) continue;
      if (placed.some((q) => q.slug === cand.slug)) continue; // 이미 이 방에 있는 모델은 중복 제안하지 않는다
      const placement = findPassingPlacement(room, others, cand, p);
      if (!placement) continue;
      const rankDiff = cand.rank - fromItem.rank;
      const rankDiffLabel = rankDiff === 0 ? "동일 순위" : rankDiff < 0 ? `순위 ${-rankDiff}계단 높음` : `순위 ${rankDiff}계단 낮음`;
      cands.push({
        fromSlug: p.slug,
        fromName: fromItem.name,
        fromRank: fromItem.rank,
        fromDelta: fromItem.delta,
        toSlug: cand.slug,
        toName: cand.name,
        toRank: cand.rank,
        toPrevRank: cand.previousRank,
        toDelta: cand.delta,
        rankDiff,
        placement,
        categoryName: cat.name,
        line: `#${fromItem.rank} → #${cand.rank} (${rankDiffLabel} · ${deltaText(cand.delta)}) · 이 방에 통과`,
      });
    }
    cands.sort((a, b) => a.toRank - b.toRank || a.placement.y - b.placement.y || a.placement.x - b.placement.x);
    out.push(...cands.slice(0, 2));
  }
  return out;
}

/* ───────────────────────── 프리셋 3개: AI 추천 16개 중 통과 개수 ───────────────────────── */

export interface PresetFitStat {
  presetId: string;
  name: string;
  w: number;
  h: number;
  pyeong: number;
  total: number;
  passCount: number;
  pct: number;
  bestPassSlug: string | null;
  bestPassName: string | null;
  bestPassRank: number | null;
  bestPassCategory: string | null;
}

function basePlacedFromPreset(preset: RoomPreset): PlacedItem[] {
  const out: PlacedItem[] = [];
  for (const s of preset.placed) {
    const spec = ITEM_BY_SLUG[s.slug];
    if (!spec) continue;
    out.push({ slug: spec.slug, x: s.x, y: s.y, rot: 0, w: spec.w, d: spec.d });
  }
  return out;
}

let presetStatsCache: { key: string; stats: PresetFitStat[] } | null = null;

function catalogStatKey(catalog: RoomCatalog): string {
  return (
    catalog.weekStart +
    "|" +
    catalog.categories
      .map((c) => `${c.key}:${c.items.map((i) => `${i.slug}@${i.rank}`).join(",")}`)
      .join("|")
  );
}

/**
 * 5평·6평·7.5평 프리셋 기본 배치(3개) 위에 GenRank AI 추천 16개를 하나씩 실제로 놓아
 * "이 방에 통과: 입주 가능"이 되는 모델 수를 센다. 순수 기하 + 실시간 카탈로그 순위 기준.
 */
export function computePresetFitStats(catalog: RoomCatalog): PresetFitStat[] {
  const key = catalogStatKey(catalog);
  if (presetStatsCache && presetStatsCache.key === key) return presetStatsCache.stats;
  const all = Object.values(catalog.bySlug);
  const stats: PresetFitStat[] = [];
  for (const id of PRESET_ORDER) {
    const preset = PRESETS[id];
    const room: RoomConfig = {
      w: preset.w,
      h: preset.h,
      door: { ...preset.door },
      window: preset.window ? { ...preset.window } : null,
      outlet: preset.outlet ? { ...preset.outlet } : null,
    };
    const base = basePlacedFromPreset(preset);
    const baseFit = evaluateRoom(room, base);
    const passed: CatalogItem[] = [];
    for (const it of all) {
      const inBase = base.some((p) => p.slug === it.slug);
      if (inBase) {
        if (baseFit.itemStatus[it.slug] === "ok") passed.push(it);
        continue;
      }
      const others = base;
      const spot = findPassingPlacement(room, others, it, null, 30);
      if (spot) passed.push(it);
    }
    passed.sort((a, b) => a.rank - b.rank);
    const best = passed[0] ?? null;
    stats.push({
      presetId: id,
      name: preset.name,
      w: preset.w,
      h: preset.h,
      pyeong: roomPyeong(room),
      total: all.length,
      passCount: passed.length,
      pct: Math.round((passed.length / Math.max(1, all.length)) * 100),
      bestPassSlug: best?.slug ?? null,
      bestPassName: best?.name ?? null,
      bestPassRank: best?.rank ?? null,
      bestPassCategory: best?.categoryName ?? null,
    });
  }
  presetStatsCache = { key, stats };
  return stats;
}

export function matchPresetStat(room: Pick<RoomConfig, "w" | "h">, stats: PresetFitStat[]): PresetFitStat | null {
  return stats.find((s) => s.w === room.w && s.h === room.h) ?? null;
}

/* ───────────────────────── 실시간 발견 카드 ───────────────────────── */

export interface DiscoveryBlocked {
  slug: string;
  name: string;
  rank: number;
  delta: number | null;
  status: "error" | "warn";
  label: string;
  deficitCm: number;
  message: string;
}

export interface DiscoveryGap {
  categoryName: string;
  topName: string;
  topScore: number;
  topRank: number;
  topPrev: number | null;
  itemSlug: string;
  itemName: string;
  itemRank: number;
  itemScore: number;
  gap: number;
  pctOfTop: number | null;
}

export interface DiscoveryWeekly {
  up: { slug: string; name: string; from: number; to: number; delta: number } | null;
  down: { slug: string; name: string; from: number; to: number; delta: number } | null;
  topMover: { categoryName: string; name: string; from: number; to: number; delta: number } | null;
}

export interface DiscoverySpread {
  slug: string;
  name: string;
  rank: number;
  spread: number;
  maxModel: string;
  maxMentions: number;
  minModel: string;
  minMentions: number;
  trials: number;
  mentions: number;
  totalTrials: number;
  modelCount: number;
  fromWeek: string | null;
  toWeek: string | null;
}

export interface DiscoveryResult {
  headline: string;
  /** 모바일 1줄 스트립용 짧은 핵심 발견 */
  stripHeadline: string;
  headlineKind: "blocked" | "pass" | "empty";
  blocked: DiscoveryBlocked | null;
  bestPlaced: { slug: string; name: string; rank: number; delta: number | null } | null;
  gap: DiscoveryGap | null;
  weekly: DiscoveryWeekly | null;
  spread: DiscoverySpread | null;
  alternatives: DiscoveryAlt[];
  counts: { placed: number; ok: number; warn: number; error: number };
  presetStat: PresetFitStat | null;
}

export function buildDiscovery(
  roomIn: RoomConfig,
  placed: PlacedItem[],
  fit: FitResult,
  catalog: RoomCatalog,
  presetStats: PresetFitStat[],
): DiscoveryResult {
  const room = clampDoorPos(roomIn);
  const presetStat = matchPresetStat(room, presetStats);
  const placedItems = placed
    .map((p) => ({ p, item: catalog.bySlug[p.slug] }))
    .filter((x): x is { p: PlacedItem; item: CatalogItem } => Boolean(x.item));
  const sorted = [...placedItems].sort((a, b) => a.item.rank - b.item.rank);
  const counts = { placed: placed.length, ok: 0, warn: 0, error: 0 };
  for (const { p } of placedItems) {
    const st = fit.itemStatus[p.slug] ?? "ok";
    if (st === "error") counts.error++;
    else if (st === "warn") counts.warn++;
    else counts.ok++;
  }

  // 1) AI가 가장 먼저 추천(최저 순위 번호)하지만 이 방에서 막힌 물건
  let blocked: DiscoveryBlocked | null = null;
  let bestBlockedDeficit = -1;
  for (const { p, item } of sorted) {
    const st = fit.itemStatus[p.slug] ?? "ok";
    if (st === "ok") continue;
    const deficits = itemDeficits(room, placed, fit, p.slug);
    const top = [...deficits].sort((a, b) => b.deficitCm - a.deficitCm)[0] ?? null;
    const deficitCm = top?.deficitCm ?? 0;
    if (!blocked || item.rank < catalog.bySlug[blocked.slug].rank || (item.rank === catalog.bySlug[blocked.slug].rank && deficitCm > bestBlockedDeficit)) {
      const msg = fit.violations.find((v) => v.slugs.includes(p.slug) && v.severity === (st === "error" ? "error" : "warn"))?.message ?? "";
      blocked = {
        slug: p.slug,
        name: item.name,
        rank: item.rank,
        delta: item.delta,
        status: st,
        label: top?.label ?? (st === "error" ? "배치 간섭" : "여유 부족"),
        deficitCm,
        message: msg,
      };
      bestBlockedDeficit = deficitCm;
    }
  }

  // 2) 이 방에서 통과한 것 중 AI 최고 추천(=최저 순위 번호)
  const bestPlacedItem = sorted.find(({ p }) => (fit.itemStatus[p.slug] ?? "ok") === "ok") ?? sorted[0] ?? null;
  const bestPlaced = bestPlacedItem
    ? { slug: bestPlacedItem.item.slug, name: bestPlacedItem.item.name, rank: bestPlacedItem.item.rank, delta: bestPlacedItem.item.delta }
    : null;

  // 3) 카테고리 1위 대비 내 배치 항목 격차 (같은 카테고리·같은 주차 점수만 비교)
  let gap: DiscoveryGap | null = null;
  const gapItem = bestPlacedItem?.item ?? null;
  if (gapItem) {
    const cat = catalog.categories.find((c) => c.key === gapItem.category);
    if (cat && cat.top && cat.top.score > 0) {
      gap = {
        categoryName: cat.name,
        topName: cat.top.name,
        topScore: cat.top.score,
        topRank: cat.top.rank,
        topPrev: cat.top.previousRank,
        itemSlug: gapItem.slug,
        itemName: gapItem.name,
        itemRank: gapItem.rank,
        itemScore: gapItem.score,
        gap: round1(cat.top.score - gapItem.score),
        pctOfTop: gapItem.scorePctOfTop,
      };
    }
  }

  // 4) 최근 1주(previous_week → week_start) AI 추천 변동
  const allItems = Object.values(catalog.bySlug);
  const withDelta = allItems.filter((i) => i.delta !== null && i.delta !== 0);
  const upItem = [...withDelta].filter((i) => (i.delta ?? 0) > 0).sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))[0] ?? null;
  const downItem = [...withDelta].filter((i) => (i.delta ?? 0) < 0).sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0))[0] ?? null;
  let topMover: DiscoveryWeekly["topMover"] = null;
  for (const cat of catalog.categories) {
    for (const mv of cat.movers) {
      const d = mv.previousRank - mv.rank;
      if (!topMover || Math.abs(d) > Math.abs(topMover.delta)) {
        topMover = { categoryName: cat.name, name: mv.name, from: mv.previousRank, to: mv.rank, delta: d };
      }
    }
  }
  const weekly: DiscoveryWeekly = {
    up: upItem && upItem.previousRank !== null ? { slug: upItem.slug, name: upItem.name, from: upItem.previousRank, to: upItem.rank, delta: upItem.delta ?? 0 } : null,
    down: downItem && downItem.previousRank !== null ? { slug: downItem.slug, name: downItem.name, from: downItem.previousRank, to: downItem.rank, delta: downItem.delta ?? 0 } : null,
    topMover,
  };

  // 5) AI 6곳 모델별 언급 편차 — 방에 놓인 항목 우선, 없으면 전체 카탈로그에서 최대 편차
  const withMatrix = (placedItems.map((x) => x.item) as CatalogItem[]).filter((i) => i.matrix);
  const pool = withMatrix.length ? withMatrix : allItems.filter((i) => i.matrix);
  const spreadItem = [...pool].sort((a, b) => (b.matrix?.spread ?? 0) - (a.matrix?.spread ?? 0))[0] ?? null;
  let spread: DiscoverySpread | null = null;
  if (spreadItem && spreadItem.matrix) {
    const m = spreadItem.matrix;
    spread = {
      slug: spreadItem.slug,
      name: spreadItem.name,
      rank: spreadItem.rank,
      spread: m.spread,
      maxModel: m.maxModel,
      maxMentions: m.maxMentions,
      minModel: m.minModel,
      minMentions: m.minMentions,
      trials: m.cells.length ? m.cells[0].trials : 0,
      mentions: m.mentions,
      totalTrials: m.trials,
      modelCount: m.cells.length,
      fromWeek: m.fromWeek,
      toWeek: m.toWeek,
    };
  }

  // 6) 1클릭 대체 모델
  const alternatives = findAlternatives(room, placed, fit, catalog);

  // 7) 핵심 발견 1줄 (카드용 전체 문장 + 상단 스트립용 짧은 문장)
  let headline = "";
  let stripHeadline = "";
  let headlineKind: DiscoveryResult["headlineKind"] = "empty";
  if (blocked) {
    headlineKind = "blocked";
    const def = blocked.deficitCm > 0 ? `배치 여유 −${fmt1(blocked.deficitCm)}cm` : blocked.label;
    headline = `AI가 가장 먼저 추천하지만 이 원룸에서 막히는 모델: ${blocked.name} (GenRank #${blocked.rank} · ${def})`;
    const shortName = catalog.bySlug[blocked.slug]?.shortName ?? blocked.name;
    stripHeadline =
      blocked.deficitCm > 0
        ? `AI 1순위 #${blocked.rank} ${shortName} 막힘 · 배치 여유 −${fmt1(blocked.deficitCm)}cm`
        : `AI 1순위 #${blocked.rank} ${shortName} 막힘 · ${blocked.label}`;
  } else if (bestPlaced) {
    headlineKind = "pass";
    headline = `AI 최고 추천 ${bestPlaced.name} #${bestPlaced.rank}도 이 방에서 통과 — 최소 통로 ${fit.corridor.width}cm · 바닥 점유율 ${fit.areaPct}%`;
    const shortName = catalog.bySlug[bestPlaced.slug]?.shortName ?? bestPlaced.name;
    stripHeadline = `AI 최고 추천 #${bestPlaced.rank} ${shortName} 통과 · 통로 ${fit.corridor.width}cm`;
  } else {
    headlineKind = "empty";
    headline = presetStat
      ? `아직 놓은 물건이 없습니다 — 이 방(${presetStat.name})에 AI 추천 ${presetStat.total}개 중 ${presetStat.passCount}개가 통과합니다`
      : "아직 놓은 물건이 없습니다 — 팔레트에서 GenRank AI 추천 항목을 놓아 보세요";
    stripHeadline = presetStat
      ? `이 방(${presetStat.name}): AI 추천 ${presetStat.total}개 중 ${presetStat.passCount}개 통과`
      : "아직 놓은 물건이 없습니다 — 팔레트에서 AI 추천 항목을 놓아 보세요";
  }

  return { headline, stripHeadline, headlineKind, blocked, bestPlaced, gap, weekly, spread, alternatives, counts, presetStat };
}

export { deltaText, fmt1 };
