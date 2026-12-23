/**
 * v13 「내 원룸에 진짜 들어가?」 — 순수 기하 간섭 엔진 (2D, 단위 cm).
 * 좌표계: x = 0(왼쪽) → room.w(오른쪽), y = 0(위쪽) → room.h(아래쪽).
 * - 물체-물체 AABB 겹침
 * - 현관문 90° 열림 부채꼴(사분원) × 물체 간섭
 * - 현관 → 방 중앙 60cm 통로(최대 여유 폭) BFS
 * - 창문 30cm 밴드 / 콘센트 / 배면·전면 여유 / 바닥 점유율
 */

import { ITEM_BY_SLUG, type Hinge, type RoomConfig, type Swing, type Wall } from "./catalog-specs";

export interface PlacedItem {
  slug: string;
  x: number;
  y: number;
  rot: number;
  /** rot이 반영된 실제 바닥 footprint: x축 길이 */
  w: number;
  /** rot이 반영된 실제 바닥 footprint: y축 길이 */
  d: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  d: number;
}
export interface Pt {
  x: number;
  y: number;
}

export interface DoorSector {
  hinge: Pt;
  /** 닫힌 문짝 방향(단위벡터) */
  closed: Pt;
  /** 90° 열린 문짝 방향(단위벡터) */
  open: Pt;
  /** 문 열림 부채꼴 반지름 = 문 폭 */
  r: number;
  inward: Pt;
  wall: Wall;
  center: Pt;
  width: number;
  swing: Swing;
  hingeSide: Hinge;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function itemRect(p: PlacedItem): Rect {
  return { x: p.x, y: p.y, w: p.w, d: p.d };
}

/** rot: 0=+y(아래), 90=−x(왼쪽), 180=−y(위), 270=+x(오른쪽) — 시계 방향 회전 */
export function frontVector(rot: number): Pt {
  const r = ((rot % 360) + 360) % 360;
  if (r === 90) return { x: -1, y: 0 };
  if (r === 180) return { x: 0, y: -1 };
  if (r === 270) return { x: 1, y: 0 };
  return { x: 0, y: 1 };
}
export function backVector(rot: number): Pt {
  const f = frontVector(rot);
  return { x: -f.x, y: -f.y };
}

function rectsOverlap(a: Rect, b: Rect, eps = 0.01): boolean {
  return a.x < b.x + b.w - eps && a.x + a.w > b.x + eps && a.y < b.y + b.d - eps && a.y + a.d > b.y + eps;
}

function overlapRect(a: Rect, b: Rect): Rect | null {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.d, b.y + b.d);
  if (x2 - x1 <= 0.01 || y2 - y1 <= 0.01) return null;
  return { x: x1, y: y1, w: x2 - x1, d: y2 - y1 };
}

export function rectInside(inner: Rect, outer: Rect): boolean {
  return inner.x >= outer.x - 0.01 && inner.y >= outer.y - 0.01 && inner.x + inner.w <= outer.x + outer.w + 0.01 && inner.y + inner.d <= outer.y + outer.d + 0.01;
}

interface WallFrame {
  len: number;
  inward: Pt;
  tangent: Pt;
  /** 거리 s(벽을 따라) → 벽 위 좌표 */
  at: (s: number) => Pt;
}

export function wallFrame(room: RoomConfig, wall: Wall): WallFrame {
  switch (wall) {
    case "top":
      return { len: room.w, inward: { x: 0, y: 1 }, tangent: { x: 1, y: 0 }, at: (s) => ({ x: s, y: 0 }) };
    case "bottom":
      return { len: room.w, inward: { x: 0, y: -1 }, tangent: { x: 1, y: 0 }, at: (s) => ({ x: s, y: room.h }) };
    case "left":
      return { len: room.h, inward: { x: 1, y: 0 }, tangent: { x: 0, y: 1 }, at: (s) => ({ x: 0, y: s }) };
    default:
      return { len: room.h, inward: { x: -1, y: 0 }, tangent: { x: 0, y: 1 }, at: (s) => ({ x: room.w, y: s }) };
  }
}

export function clampDoorPos(room: RoomConfig): RoomConfig {
  const d = room.door;
  const frame = wallFrame(room, d.wall);
  const half = d.width / 2;
  const pos = clamp(d.pos, half, Math.max(half, frame.len - half));
  if (pos === d.pos) return room;
  return { ...room, door: { ...d, pos } };
}

export function doorSector(room: RoomConfig): DoorSector {
  const d = room.door;
  const frame = wallFrame(room, d.wall);
  const half = d.width / 2;
  const hCoord = d.hinge === "low" ? d.pos - half : d.pos + half;
  const oCoord = d.hinge === "low" ? d.pos + half : d.pos - half;
  const hinge = frame.at(hCoord);
  const other = frame.at(oCoord);
  const closed = { x: other.x - hinge.x, y: other.y - hinge.y };
  const cl = Math.hypot(closed.x, closed.y) || 1;
  const closedUnit = { x: closed.x / cl, y: closed.y / cl };
  const openUnit = d.swing === "in" ? frame.inward : { x: -frame.inward.x, y: -frame.inward.y };
  const center = frame.at(d.pos);
  return {
    hinge,
    closed: closedUnit,
    open: openUnit,
    r: d.width,
    inward: frame.inward,
    wall: d.wall,
    center,
    width: d.width,
    swing: d.swing,
    hingeSide: d.hinge,
  };
}

export function pointInSector(p: Pt, s: DoorSector): boolean {
  const dx = p.x - s.hinge.x;
  const dy = p.y - s.hinge.y;
  const d2 = dx * dx + dy * dy;
  if (d2 > s.r * s.r + 0.01) return false;
  const dot1 = dx * s.closed.x + dy * s.closed.y;
  const dot2 = dx * s.open.x + dy * s.open.y;
  return dot1 >= -0.01 && dot2 >= -0.01;
}

function pointInRect(p: Pt, r: Rect): boolean {
  return p.x >= r.x - 0.01 && p.x <= r.x + r.w + 0.01 && p.y >= r.y - 0.01 && p.y <= r.y + r.d + 0.01;
}

/** 사분원(90° 문 열림 부채꼴) × 사각형 간섭 — 모서리·호·반지름·경첩점 검사 */
export function sectorIntersectsRect(s: DoorSector, r: Rect): boolean {
  if (pointInRect(s.hinge, r)) return true;
  const corners: Pt[] = [
    { x: r.x, y: r.y },
    { x: r.x + r.w, y: r.y },
    { x: r.x, y: r.y + r.d },
    { x: r.x + r.w, y: r.y + r.d },
  ];
  for (const c of corners) if (pointInSector(c, s)) return true;
  // 호(arc) 표본
  const N = 72;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let vx = s.closed.x * (1 - t) + s.open.x * t;
    let vy = s.closed.y * (1 - t) + s.open.y * t;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
    if (pointInRect({ x: s.hinge.x + vx * s.r, y: s.hinge.y + vy * s.r }, r)) return true;
  }
  // 두 반지름 변 표본
  const steps = Math.max(8, Math.ceil(s.r / 4));
  for (let i = 0; i <= steps; i++) {
    const dist = (s.r * i) / steps;
    for (const dir of [s.closed, s.open]) {
      if (pointInRect({ x: s.hinge.x + dir.x * dist, y: s.hinge.y + dir.y * dist }, r)) return true;
    }
  }
  return false;
}

/** 물체 정면(도어/작업 공간) 여유 구역 */
export function frontZoneRect(p: PlacedItem): Rect | null {
  const spec = ITEM_BY_SLUG[p.slug];
  if (!spec || spec.frontClear <= 0) return null;
  const c = spec.frontClear;
  const f = frontVector(p.rot);
  if (f.y === 1) return { x: p.x, y: p.y + p.d, w: p.w, d: c };
  if (f.y === -1) return { x: p.x, y: p.y - c, w: p.w, d: c };
  if (f.x === -1) return { x: p.x - c, y: p.y, w: c, d: p.d };
  return { x: p.x + p.w, y: p.y, w: c, d: p.d };
}

/** 배면 방향으로 벽까지 남은 거리 */
export function backGap(room: RoomConfig, p: PlacedItem): number {
  const b = backVector(p.rot);
  if (b.y === -1) return p.y;
  if (b.y === 1) return room.h - (p.y + p.d);
  if (b.x === -1) return p.x;
  return room.w - (p.x + p.w);
}

function bandRect(room: RoomConfig, wall: Wall, pos: number, width: number, depth: number): Rect {
  const frame = wallFrame(room, wall);
  const s1 = clamp(pos - width / 2, 0, frame.len);
  const s2 = clamp(pos + width / 2, 0, frame.len);
  const a = frame.at(s1);
  const b = frame.at(s2);
  const ix = frame.inward.x * depth;
  const iy = frame.inward.y * depth;
  const x1 = Math.min(a.x, b.x, a.x + ix, b.x + ix);
  const x2 = Math.max(a.x, b.x, a.x + ix, b.x + ix);
  const y1 = Math.min(a.y, b.y, a.y + iy, b.y + iy);
  const y2 = Math.max(a.y, b.y, a.y + iy, b.y + iy);
  return { x: x1, y: y1, w: Math.max(0.1, x2 - x1), d: Math.max(0.1, y2 - y1) };
}

export function windowBandRect(room: RoomConfig): Rect | null {
  if (!room.window) return null;
  return bandRect(room, room.window.wall, room.window.pos, room.window.width, 30);
}
export function outletBandRect(room: RoomConfig): Rect | null {
  if (!room.outlet) return null;
  return bandRect(room, room.outlet.wall, room.outlet.pos, 16, 14);
}

/* ───────────────────────── 통로 폭 계산 ───────────────────────── */

function distToRect(px: number, py: number, r: Rect): number {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.d));
  return Math.hypot(dx, dy);
}

export interface CorridorResult {
  /** 현관 → 방 중앙 최소 통로 폭(cm) = 2 × 최대 여유 반경 */
  width: number;
  /** 60cm 이상 통로 확보 여부 */
  ok: boolean;
  reachable: boolean;
}

/**
 * 격자 5cm 위에서 '점유물/벽으로부터의 거리(clearance)'를 구하고,
 * 현관 안쪽 시작점에서 방 중앙 100×100cm 박스까지 clearance ≥ c 인 경로가
 * 존재하는 가장 큰 c 를 찾는다 → 통로 폭 = 2c (최대 120cm 탐색).
 */
export function computeCorridor(room: RoomConfig, placed: PlacedItem[]): CorridorResult {
  const STEP = 5;
  const cols = Math.max(1, Math.floor(room.w / STEP));
  const rows = Math.max(1, Math.floor(room.h / STEP));
  const rects = placed.map(itemRect);
  const clear = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const py = (j + 0.5) * STEP;
    for (let i = 0; i < cols; i++) {
      const px = (i + 0.5) * STEP;
      let c = Math.min(px, room.w - px, py, room.h - py);
      for (const r of rects) {
        const d = distToRect(px, py, r);
        if (d < c) c = d;
      }
      clear[j * cols + i] = c;
    }
  }
  const sector = doorSector(room);
  const sx = clamp(sector.center.x + sector.inward.x * 50, 2.5, room.w - 2.5);
  const sy = clamp(sector.center.y + sector.inward.y * 50, 2.5, room.h - 2.5);
  const si = clamp(Math.floor(sx / STEP), 0, cols - 1);
  const sj = clamp(Math.floor(sy / STEP), 0, rows - 1);

  const cx = room.w / 2;
  const cy = room.h / 2;
  const goal: boolean[] = new Array(cols * rows).fill(false);
  for (let j = 0; j < rows; j++) {
    const py = (j + 0.5) * STEP;
    for (let i = 0; i < cols; i++) {
      const px = (i + 0.5) * STEP;
      if (Math.abs(px - cx) <= 50 && Math.abs(py - cy) <= 50) goal[j * cols + i] = true;
    }
  }

  const visited = new Int32Array(cols * rows);
  const queue = new Int32Array(cols * rows);
  let stamp = 0;
  function canReach(threshold: number): boolean {
    stamp++;
    if (clear[sj * cols + si] < threshold) return false;
    let head = 0;
    let tail = 0;
    queue[tail++] = sj * cols + si;
    visited[sj * cols + si] = stamp;
    while (head < tail) {
      const idx = queue[head++];
      if (goal[idx]) return true;
      const i = idx % cols;
      const j = (idx - i) / cols;
      if (i > 0) {
        const n = idx - 1;
        if (visited[n] !== stamp && clear[n] >= threshold) {
          visited[n] = stamp;
          queue[tail++] = n;
        }
      }
      if (i < cols - 1) {
        const n = idx + 1;
        if (visited[n] !== stamp && clear[n] >= threshold) {
          visited[n] = stamp;
          queue[tail++] = n;
        }
      }
      if (j > 0) {
        const n = idx - cols;
        if (visited[n] !== stamp && clear[n] >= threshold) {
          visited[n] = stamp;
          queue[tail++] = n;
        }
      }
      if (j < rows - 1) {
        const n = idx + cols;
        if (visited[n] !== stamp && clear[n] >= threshold) {
          visited[n] = stamp;
          queue[tail++] = n;
        }
      }
    }
    return false;
  }

  // 통로 폭은 현관문 폭(90cm)을 넘을 수 없으므로 clearance 탐색 상한 = 문 폭/2
  const cap = Math.floor(Math.min(60, sector.width / 2));
  let best = -1;
  for (let c = cap; c >= 0; c--) {
    if (canReach(c)) {
      best = c;
      break;
    }
  }
  if (best < 0) return { width: 0, ok: false, reachable: false };
  const width = Math.min(sector.width, Math.round(best * 2));
  return { width, ok: width >= 60, reachable: true };
}

/* ───────────────────────── 종합 판정 ───────────────────────── */

export type Verdict = "pass" | "warn" | "fail";

export interface Violation {
  kind: "overlap" | "doorArc" | "bounds" | "corridor" | "window" | "outlet" | "backClear" | "frontClear" | "area";
  severity: "error" | "warn";
  slugs: string[];
  message: string;
}

export interface FitResult {
  verdict: Verdict;
  verdictLabel: string;
  violations: Violation[];
  errors: Violation[];
  warns: Violation[];
  corridor: CorridorResult;
  areaPct: number;
  itemStatus: Record<string, "error" | "warn" | "ok">;
  doorBlocked: boolean;
  doorSector: DoorSector;
  frontZones: { slug: string; rect: Rect; blocked: boolean }[];
  overlapRects: Rect[];
  placedCount: number;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  pass: "통과: 입주 가능",
  warn: "주의: 통로 좁음",
  fail: "불가: 간섭 발생",
};

export function nameOf(slug: string): string {
  return ITEM_BY_SLUG[slug]?.shortName ?? slug;
}

/** 마지막 글자에 받침이 있는지 (한글 음절 기준) */
function hasBatchim(word: string): boolean {
  const s = word.trim();
  if (!s) return false;
  const c = s.charCodeAt(s.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return false;
  return (c - 0xac00) % 28 !== 0;
}
/** 조사 선택: "가이"→가/이, "와과"→와/과, "을를"→을/를 */
export function josa(word: string, pair: "가이" | "와과" | "을를"): string {
  const b = hasBatchim(word);
  if (pair === "가이") return b ? "이" : "가";
  if (pair === "와과") return b ? "과" : "와";
  return b ? "을" : "를";
}

export function evaluateRoom(roomIn: RoomConfig, placed: PlacedItem[]): FitResult {
  const room = clampDoorPos(roomIn);
  const violations: Violation[] = [];
  const status: Record<string, "error" | "warn" | "ok"> = {};
  for (const p of placed) status[p.slug] = "ok";
  const mark = (slugs: string[], sev: "error" | "warn") => {
    for (const s of slugs) {
      if (!(s in status)) continue;
      if (sev === "error") status[s] = "error";
      else if (status[s] !== "error") status[s] = "warn";
    }
  };
  const frontZones: { slug: string; rect: Rect; blocked: boolean }[] = [];
  const overlapRects: Rect[] = [];

  // 1) 방 밖으로 벗어남
  for (const p of placed) {
    if (p.x < -0.01 || p.y < -0.01 || p.x + p.w > room.w + 0.01 || p.y + p.d > room.h + 0.01) {
      violations.push({ kind: "bounds", severity: "error", slugs: [p.slug], message: `${nameOf(p.slug)}${josa(nameOf(p.slug), "가이")} 방 밖으로 벗어났습니다` });
      mark([p.slug], "error");
    }
  }

  // 2) 물체-물체 AABB 겹침
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i];
      const b = placed[j];
      if (a.slug === b.slug) continue;
      const ov = overlapRect(itemRect(a), itemRect(b));
      if (ov) {
        overlapRects.push(ov);
        violations.push({
          kind: "overlap",
          severity: "error",
          slugs: [a.slug, b.slug],
          message: `${nameOf(a.slug)}${josa(nameOf(a.slug), "와과")} ${nameOf(b.slug)}${josa(nameOf(b.slug), "가이")} ${Math.round(ov.w)}×${Math.round(ov.d)}cm 겹칩니다`,
        });
        mark([a.slug, b.slug], "error");
      }
    }
  }

  // 3) 현관문 90° 열림 호 간섭 — 바깥쪽 열림은 문이 방 밖으로 열리므로 방 안 물건과는 겹치지 않는다.
  //    (방 안쪽 문간이 막히면 아래 통로 BFS에서 잡힌다)
  const sector = doorSector(room);
  let doorBlocked = false;
  if (sector.swing === "in") {
    for (const p of placed) {
      if (sectorIntersectsRect(sector, itemRect(p))) {
        doorBlocked = true;
        violations.push({
          kind: "doorArc",
          severity: "error",
          slugs: [p.slug],
          message: `현관문 90° 열림 반경(${sector.width}cm)이 ${nameOf(p.slug)}${josa(nameOf(p.slug), "와과")} 겹칩니다`,
        });
        mark([p.slug], "error");
      }
    }
  }

  // 4) 통로 폭
  const corridor = computeCorridor(room, placed);
  if (!corridor.ok) {
    violations.push({
      kind: "corridor",
      severity: "warn",
      slugs: [],
      message:
        corridor.width <= 0
          ? `현관에서 방 중앙까지 통로가 막혀 있습니다(최소 통로 0cm)`
          : `현관 → 방 중앙 최소 통로 ${corridor.width}cm — 60cm 미만이라 통로가 좁습니다`,
    });
  }

  // 5) 창문 가림
  const wb = windowBandRect(room);
  if (wb) {
    for (const p of placed) {
      if (rectsOverlap(itemRect(p), wb)) {
        violations.push({ kind: "window", severity: "warn", slugs: [p.slug], message: `창문 앞 30cm를 ${nameOf(p.slug)}${josa(nameOf(p.slug), "가이")} 가립니다` });
        mark([p.slug], "warn");
      }
    }
  }

  // 6) 콘센트 가림
  const ob = outletBandRect(room);
  if (ob) {
    for (const p of placed) {
      if (rectsOverlap(itemRect(p), ob)) {
        violations.push({ kind: "outlet", severity: "warn", slugs: [p.slug], message: `콘센트(플러그 자리)를 ${nameOf(p.slug)}${josa(nameOf(p.slug), "가이")} 가립니다` });
        mark([p.slug], "warn");
      }
    }
  }

  // 7) 배면 여유 / 8) 전면 개폐 여유
  for (const p of placed) {
    const spec = ITEM_BY_SLUG[p.slug];
    if (!spec) continue;
    if (spec.backClear > 0) {
      const gap = backGap(room, p);
      if (gap < spec.backClear - 0.01) {
        violations.push({
          kind: "backClear",
          severity: "warn",
          slugs: [p.slug],
          message: `${nameOf(p.slug)}: ${spec.backLabel} — 벽에서 ${round1(Math.max(0, gap))}cm밖에 안 띄었습니다`,
        });
        mark([p.slug], "warn");
      }
    }
    const zone = frontZoneRect(p);
    if (zone) {
      let blocked = false;
      if (!rectInside(zone, { x: 0, y: 0, w: room.w, d: room.h })) {
        blocked = true;
        violations.push({
          kind: "frontClear",
          severity: "warn",
          slugs: [p.slug],
          message: `${nameOf(p.slug)}: ${spec.frontLabel} 공간이 벽에 막힙니다`,
        });
        mark([p.slug], "warn");
      }
      for (const q of placed) {
        if (q.slug === p.slug) continue;
        if (rectsOverlap(zone, itemRect(q))) {
          blocked = true;
          violations.push({
            kind: "frontClear",
            severity: "warn",
            slugs: [p.slug, q.slug],
            message: `${nameOf(p.slug)}: ${spec.frontLabel} 구역을 ${nameOf(q.slug)}${josa(nameOf(q.slug), "가이")} 막습니다`,
          });
          mark([p.slug, q.slug], "warn");
        }
      }
      frontZones.push({ slug: p.slug, rect: zone, blocked });
    }
  }

  // 9) 점유율
  const area = placed.reduce((sum, p) => sum + p.w * p.d, 0);
  const areaPct = round1((area / (room.w * room.h)) * 100);
  if (areaPct > 45) {
    violations.push({ kind: "area", severity: "warn", slugs: [], message: `바닥 점유율 ${areaPct}% — 45%를 넘으면 동선이 좁아집니다` });
  }

  const errors = violations.filter((v) => v.severity === "error");
  const warns = violations.filter((v) => v.severity === "warn");
  const verdict: Verdict = errors.length > 0 ? "fail" : warns.length > 0 ? "warn" : "pass";

  return {
    verdict,
    verdictLabel: VERDICT_LABEL[verdict],
    violations,
    errors,
    warns,
    corridor,
    areaPct,
    itemStatus: status,
    doorBlocked,
    doorSector: sector,
    frontZones,
    overlapRects,
    placedCount: placed.length,
  };
}

/** 겹침 없이 놓을 수 있는 첫 자리 찾기 (10cm 격자, 문 열림 부채꼴도 피함) */
export function findFreeSpot(roomIn: RoomConfig, placed: PlacedItem[], w: number, d: number): { x: number; y: number } {
  const room = clampDoorPos(roomIn);
  const sector = doorSector(room);
  const margin = 10;
  const fits = (x: number, y: number, ignore?: string): boolean => {
    if (x < 0 || y < 0 || x + w > room.w || y + d > room.h) return false;
    const rect: Rect = { x, y, w, d };
    for (const q of placed) {
      if (q.slug === ignore) continue;
      const qr = itemRect(q);
      if (rectsOverlap(rect, qr)) return false;
    }
    if (sectorIntersectsRect(sector, rect)) return false;
    const wb = windowBandRect(room);
    if (wb && rectsOverlap(rect, wb)) return false;
    return true;
  };
  const xs: number[] = [];
  for (let x = margin; x <= room.w - w - margin + 0.01; x += 10) xs.push(x);
  const ys: number[] = [];
  for (let y = margin; y <= room.h - d - margin + 0.01; y += 10) ys.push(y);
  for (const y of ys) for (const x of xs) if (fits(x, y)) return { x, y };
  return { x: clamp(Math.round((room.w - w) / 2), 0, Math.max(0, room.w - w)), y: clamp(Math.round((room.h - d) / 2), 0, Math.max(0, room.h - d)) };
}
