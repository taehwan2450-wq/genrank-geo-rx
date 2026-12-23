/**
 * v13 상태 직렬화(공유 URL)·체크리스트·.ics·PNG 내보내기 도우미 (클라이언트 안전).
 */

import {
  ITEM_BY_SLUG,
  HINGE_LABEL,
  SWING_LABEL,
  WALL_LABEL,
  type PlacedSeed,
  type RoomConfig,
  type Wall,
} from "./catalog-specs";
import { clamp, clampDoorPos, type FitResult, type PlacedItem } from "./geometry";
import { kstTodayYmd } from "./week";

const WALLS: Wall[] = ["top", "bottom", "left", "right"];
const ROTS = [0, 90, 180, 270];

export function placedFromSeed(seeds: PlacedSeed[]): PlacedItem[] {
  const out: PlacedItem[] = [];
  for (const s of seeds) {
    const spec = ITEM_BY_SLUG[s.slug];
    if (!spec) continue;
    const rot = ROTS.includes(s.rot) ? s.rot : 0;
    const swap = rot % 180 === 90;
    out.push({
      slug: spec.slug,
      x: s.x,
      y: s.y,
      rot,
      w: swap ? spec.d : spec.w,
      d: swap ? spec.w : spec.d,
    });
  }
  return out;
}

export function rotatedSize(slug: string, rot: number): { w: number; d: number } {
  const spec = ITEM_BY_SLUG[slug];
  const swap = rot % 180 === 90;
  return { w: swap ? spec.d : spec.w, d: swap ? spec.w : spec.d };
}

/* ───────────── 공유 URL ───────────── */

/**
 * 쿼리: w,h,dw,dp,dW,ds,dh,win,wp,ww,out,op,i
 * i: "slug,x,y,rot,w,d;slug,..."  (w,d 는 회전 반영 footprint, 소수 1자리)
 */
export function encodeShareParams(room: RoomConfig, placed: PlacedItem[]): string {
  const sp = new URLSearchParams();
  const f = (n: number) => String(Math.round(n * 10) / 10);
  sp.set("w", f(room.w));
  sp.set("h", f(room.h));
  sp.set("dw", room.door.wall);
  sp.set("dp", f(room.door.pos));
  sp.set("dW", f(room.door.width));
  sp.set("ds", room.door.swing);
  sp.set("dh", room.door.hinge);
  if (room.window) {
    sp.set("win", room.window.wall);
    sp.set("wp", f(room.window.pos));
    sp.set("ww", f(room.window.width));
  } else {
    sp.set("win", "none");
  }
  if (room.outlet) {
    sp.set("out", room.outlet.wall);
    sp.set("op", f(room.outlet.pos));
  } else {
    sp.set("out", "none");
  }
  sp.set(
    "i",
    placed.map((p) => `${p.slug},${f(p.x)},${f(p.y)},${p.rot},${f(p.w)},${f(p.d)}`).join(";"),
  );
  return sp.toString();
}

export function decodeShareParams(search: string): { room: RoomConfig; placed: PlacedItem[] } | null {
  try {
    const sp = new URLSearchParams(search);
    if (!sp.has("w") || !sp.has("h")) return null;
    const num = (k: string, lo: number, hi: number, dflt: number) => {
      const raw = sp.get(k);
      if (raw === null || raw === "") return dflt;
      const n = Number(raw);
      if (!Number.isFinite(n)) return dflt;
      return clamp(n, lo, hi);
    };
    const w = num("w", 150, 1000, 300);
    const h = num("h", 150, 1000, 480);
    const dwRaw = sp.get("dw") ?? "bottom";
    const dw = (WALLS.includes(dwRaw as Wall) ? dwRaw : "bottom") as Wall;
    const doorWidth = num("dW", 60, 160, 90);
    const lineLen = dw === "top" || dw === "bottom" ? w : h;
    const dp = num("dp", doorWidth / 2, Math.max(doorWidth / 2, lineLen - doorWidth / 2), lineLen / 2);
    const ds = sp.get("ds") === "out" ? "out" : "in";
    const dh = sp.get("dh") === "high" ? "high" : "low";
    const room: RoomConfig = {
      w,
      h,
      door: { wall: dw, pos: dp, width: doorWidth, swing: ds, hinge: dh },
      window: null,
      outlet: null,
    };
    const winWall = sp.get("win");
    if (winWall && winWall !== "none" && WALLS.includes(winWall as Wall)) {
      const lineLenW = winWall === "top" || winWall === "bottom" ? w : h;
      const ww = num("ww", 40, lineLenW, Math.min(150, lineLenW * 0.5));
      const wp = num("wp", ww / 2, Math.max(ww / 2, lineLenW - ww / 2), lineLenW / 2);
      room.window = { wall: winWall as Wall, pos: wp, width: ww };
    }
    const outWall = sp.get("out");
    if (outWall && outWall !== "none" && WALLS.includes(outWall as Wall)) {
      const lineLenO = outWall === "top" || outWall === "bottom" ? w : h;
      const op = num("op", 8, Math.max(8, lineLenO - 8), lineLenO / 2);
      room.outlet = { wall: outWall as Wall, pos: op };
    }
    const placed: PlacedItem[] = [];
    const rawItems = sp.get("i") ?? "";
    for (const chunk of rawItems.split(";")) {
      if (!chunk.trim()) continue;
      const parts = chunk.split(",");
      if (parts.length < 6) continue;
      const slug = parts[0];
      const spec = ITEM_BY_SLUG[slug];
      if (!spec) continue;
      if (placed.some((p) => p.slug === slug)) continue;
      const x = Number(parts[1]);
      const y = Number(parts[2]);
      const rot = ROTS.includes(Number(parts[3])) ? Number(parts[3]) : 0;
      const iw = Number(parts[4]);
      const id = Number(parts[5]);
      if (![x, y, iw, id].every(Number.isFinite)) continue;
      const pw = clamp(iw, 5, 400);
      const pd = clamp(id, 5, 400);
      placed.push({
        slug,
        x: clamp(x, 0, Math.max(0, w - pw)),
        y: clamp(y, 0, Math.max(0, h - pd)),
        rot,
        w: pw,
        d: pd,
      });
    }
    return { room: clampDoorPos(room), placed };
  } catch {
    return null;
  }
}

/* ───────────── 체크리스트 복사 텍스트 ───────────── */

export function buildChecklist(room: RoomConfig, placed: PlacedItem[], fit: FitResult, names: Record<string, string>): string {
  const f = (n: number) => (Math.round(n * 10) / 10).toString();
  const areaM2 = (room.w * room.h) / 10000;
  const pyeong = areaM2 / 3.306;
  const lines: string[] = [];
  lines.push(`[내 원룸 구매 전 실측 체크리스트] — ${room.w}×${room.h}cm (${areaM2.toFixed(1)}㎡ · 약 ${pyeong.toFixed(1)}평)`);
  lines.push(`현관문: ${WALL_LABEL[room.door.wall]} · 폭 ${room.door.width}cm · ${SWING_LABEL[room.door.swing]} · ${HINGE_LABEL[room.door.hinge]}`);
  if (room.window) lines.push(`창문: ${WALL_LABEL[room.window.wall]} · 폭 ${room.window.width}cm`);
  lines.push(`현재 판정: ${fit.verdictLabel} · 최소 통로 ${fit.corridor.width}cm · 바닥 점유율 ${fit.areaPct}%`);
  lines.push("");
  lines.push(`□ 현관문 통과 폭(문틀 안쪽 실측): ${room.door.width}cm — 문짝 열고 들어갈 때 실제 통과 폭도 재기`);
  lines.push("□ 복도·엘리베이터 문 폭과 높이, 엘리베이터 안 회전 반경 확인");
  lines.push("□ 계단 회전 반경·계단참 폭 (냉장고·매트리스 박스 기준)");
  lines.push("□ 현관에서 방 중앙까지 60cm 통로가 실제로 나오는지 줄자로 확인");
  for (const p of placed) {
    const spec = ITEM_BY_SLUG[p.slug];
    if (!spec) continue;
    const extra: string[] = [];
    if (spec.frontClear > 0) extra.push(`${spec.frontLabel}`);
    if (spec.backClear > 0) extra.push(`${spec.backLabel}`);
    lines.push(`□ ${names[p.slug] ?? spec.shortName}: 배치 ${f(p.w)}×${f(p.d)}cm (대표 규격 ${f(spec.w)}×${f(spec.d)}×${f(spec.h)}cm)${extra.length ? " — " + extra.join(", ") : ""}`);
  }
  lines.push("□ 콘센트 위치와 개수 — 냉장고·세탁기·공기청정기 전용 콘센트 확인");
  lines.push("□ 벽면 방열·배기 여유: 냉장고 뒤 5cm, 공기청정기 10cm, 에어프라이어 뒤 10cm");
  lines.push("□ 문을 90° 열었을 때 다른 물건·벽에 부딪히지 않는지 확인");
  lines.push("□ 바닥 수평·문턱 높이(로봇청소기 8cm 문턱 통과 여부)");
  return lines.join("\n");
}

/* ───────────── .ics 리마인더 ───────────── */

export function defaultIcsDate(now: Date = new Date()): string {
  const today = kstTodayYmd(now);
  const [y, m, d] = today.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  base.setUTCDate(base.getUTCDate() + 7);
  const yy = base.getUTCFullYear();
  const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(base.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function buildIcs(dateYmd: string, summary: string, description: string, now: Date = new Date()): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateYmd);
  const ymd = m ? `${m[1]}${m[2]}${m[3]}` : defaultIcsDate(now).replace(/-/g, "");
  const nowCompact = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  // 오전 10:00 KST = 01:00Z
  const start = `${ymd}T010000Z`;
  const end = `${ymd}T013000Z`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GenRank RoomFit v13//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:roomfit-${ymd}-${nowCompact}@genrank-geo-rx.vercel.app`,
    `DTSTAMP:${nowCompact}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${icsEscape(summary)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:이사·배송일 실측 리마인더",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/* ───────────── 다운로드/클립보드 도우미 ───────────── */

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallthrough to legacy
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function exportSvgToPng(svg: SVGSVGElement, filename: string, targetWidth = 1400): Promise<boolean> {
  try {
    const vb = svg.viewBox.baseVal;
    const w = targetWidth;
    const h = Math.round((w * vb.height) / Math.max(1, vb.width));
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(w));
    clone.setAttribute("height", String(h));
    clone.removeAttribute("style");
    clone.removeAttribute("class");
    const xml = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.decoding = "sync";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("svg image load failed"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      ctx.fillStyle = "#F7F5EF";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!png) return false;
      downloadBlob(png, filename);
      return true;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return false;
  }
}
