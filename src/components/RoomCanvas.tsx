"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { HINGE_LABEL, SWING_LABEL, type RoomConfig } from "@/lib/catalog-specs";
import { clamp, frontVector, type DoorSector, type FitResult, type PlacedItem, type Rect } from "@/lib/geometry";

const PAPER = "#F7F5EF";
const PAPER_ROOM = "#FCFAF4";
const PAPER_ITEM = "#FFFDF8";
const INK = "#141413";
const MUTED = "#5F5E58";
const TEAL = "#0F766E";
const RED = "#B91C1C";
const AMBER = "#8A5A00";

const FONT = "Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
const MONO = "'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace";

export interface RoomCanvasProps {
  room: RoomConfig;
  placed: PlacedItem[];
  fit: FitResult;
  selected: string | null;
  names: Record<string, string>;
  weekIso: string;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onSelect: (slug: string | null) => void;
  onMove: (slug: string, x: number, y: number) => void;
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  const push = () => {
    if (cur) {
      lines.push(cur);
      cur = "";
    }
  };
  for (const tk of tokens) {
    if (tk.length > maxChars * 2) {
      push();
      for (let i = 0; i < tk.length && lines.length < maxLines; i += maxChars) lines.push(tk.slice(i, i + maxChars));
      continue;
    }
    if (!cur) cur = tk;
    else if ((cur + " " + tk).length <= maxChars) cur = cur + " " + tk;
    else {
      push();
      if (tk.length <= maxChars) cur = tk;
      else lines.push(tk);
    }
  }
  push();
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1].slice(0, Math.max(1, maxChars - 1)) + "…";
    return cut;
  }
  return lines;
}

/** 문 열림 부채꼴 polygon points */
function sectorPolygon(s: DoorSector): string {
  const pts: string[] = [`${s.hinge.x},${s.hinge.y}`];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let vx = s.closed.x * (1 - t) + s.open.x * t;
    let vy = s.closed.y * (1 - t) + s.open.y * t;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
    pts.push(`${(s.hinge.x + vx * s.r).toFixed(1)},${(s.hinge.y + vy * s.r).toFixed(1)}`);
  }
  return pts.join(" ");
}

function arcPath(s: DoorSector): string {
  const pts: string[] = [];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let vx = s.closed.x * (1 - t) + s.open.x * t;
    let vy = s.closed.y * (1 - t) + s.open.y * t;
    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
    pts.push(`${(s.hinge.x + vx * s.r).toFixed(1)},${(s.hinge.y + vy * s.r).toFixed(1)}`);
  }
  return `M ${pts.join(" L ")}`;
}

export default function RoomCanvas({ room, placed, fit, selected, names, weekIso, svgRef, onSelect, onMove }: RoomCanvasProps) {
  const [dragging, setDragging] = useState<string | null>(null);
  const dragRef = useRef<{ slug: string; pointerId: number; offX: number; offY: number; moved: boolean } | null>(null);

  const margin = useMemo(() => ({ top: 74, left: 68, right: 54, bottom: 80 }), []);
  const vb = `${-margin.left} ${-margin.top} ${room.w + margin.left + margin.right} ${room.h + margin.top + margin.bottom}`;

  const toSvgPoint = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const p = pt.matrixTransform(ctm.inverse());
      return { x: p.x, y: p.y };
    },
    [svgRef],
  );

  const onItemPointerDown = (e: React.PointerEvent<SVGGElement>, item: PlacedItem) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(item.slug);
    const p = toSvgPoint(e.clientX, e.clientY);
    if (!p) return;
    const svg = svgRef.current;
    try {
      svg?.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture failures
    }
    dragRef.current = { slug: item.slug, pointerId: e.pointerId, offX: p.x - item.x, offY: p.y - item.y, moved: false };
    setDragging(item.slug);
  };

  const onSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const p = toSvgPoint(e.clientX, e.clientY);
    if (!p) return;
    const item = placed.find((q) => q.slug === d.slug);
    if (!item) return;
    const rawX = p.x - d.offX;
    const rawY = p.y - d.offY;
    const nx = clamp(Math.round(rawX / 5) * 5, 0, Math.max(0, room.w - item.w));
    const ny = clamp(Math.round(rawY / 5) * 5, 0, Math.max(0, room.h - item.d));
    d.moved = true;
    if (nx !== item.x || ny !== item.y) onMove(item.slug, nx, ny);
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    try {
      svgRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragRef.current = null;
    setDragging(null);
  };

  const sector = fit.doorSector;

  return (
    <svg
      ref={svgRef}
      data-testid="room-svg"
      data-verdict={fit.verdict}
      viewBox={vb}
      preserveAspectRatio="xMidYMid meet"
      className="mx-auto block h-auto max-h-[56vh] w-full touch-none select-none sm:max-h-[70vh]"
      style={{ fontFamily: FONT }}
      role="img"
      aria-label={`원룸 2D 도면 ${room.w}×${room.h}cm — ${fit.verdictLabel}`}
      onPointerMove={onSvgPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <defs>
        <pattern id="grid-sm" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke={INK} strokeOpacity="0.055" strokeWidth="0.6" />
        </pattern>
        <pattern id="grid-lg" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M 50 0 L 0 0 0 50" fill="none" stroke={INK} strokeOpacity="0.13" strokeWidth="0.9" />
        </pattern>
        <pattern id="hatch-red" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill={RED} fillOpacity="0.14" />
          <line x1="0" y1="0" x2="0" y2="7" stroke={RED} strokeWidth="2.1" strokeOpacity="0.8" />
        </pattern>
        <pattern id="hatch-teal" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill={TEAL} fillOpacity="0.07" />
          <line x1="0" y1="0" x2="0" y2="7" stroke={TEAL} strokeWidth="1.5" strokeOpacity="0.5" />
        </pattern>
        <pattern id="hatch-amber" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="#8A5A00" fillOpacity="0.1" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#8A5A00" strokeWidth="1.3" strokeOpacity="0.55" />
        </pattern>
      </defs>

      {/* 종이 바탕 (PNG 내보내기 포함) */}
      <rect x={-margin.left} y={-margin.top} width={room.w + margin.left + margin.right} height={room.h + margin.top + margin.bottom} fill={PAPER} />

      {/* 제도 제목 블록 */}
      <text x={-margin.left + 4} y={-margin.top + 22} fontSize="15" fontWeight="800" fill={INK} letterSpacing="-0.3">
        원룸 평면도 {fmt(room.w)}×{fmt(room.h)}cm
      </text>
      <text x={-margin.left + 4} y={-margin.top + 40} fontSize="10.5" fill={MUTED}>
        현관문 {fmt(room.door.width)}cm · {SWING_LABEL[room.door.swing]} · {HINGE_LABEL[room.door.hinge]} · 1칸 = 10cm
      </text>

      {/* 판정 도장 (도면 안) */}
      <g data-testid="svg-verdict-stamp">
        <rect
          x={room.w - 146}
          y={-margin.top + 6}
          width={146}
          height={30}
          fill={PAPER}
          fillOpacity="0.85"
          stroke={fit.verdict === "pass" ? TEAL : fit.verdict === "warn" ? AMBER : RED}
          strokeWidth="2.2"
        />
        <text
          x={room.w - 73}
          y={-margin.top + 25.5}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="800"
          fill={fit.verdict === "pass" ? TEAL : fit.verdict === "warn" ? AMBER : RED}
        >
          {fit.verdictLabel}
        </text>
      </g>

      {/* 방 바닥 + 모눈 */}
      <rect x={0} y={0} width={room.w} height={room.h} fill={PAPER_ROOM} stroke="none" />
      <rect x={0} y={0} width={room.w} height={room.h} fill="url(#grid-sm)" />
      <rect x={0} y={0} width={room.w} height={room.h} fill="url(#grid-lg)" />

      {/* 빈 곳 터치 시 선택 해제 (물건보다 아래 레이어) */}
      <rect x={-margin.left} y={-margin.top} width={room.w + margin.left + margin.right} height={margin.top + room.h + margin.bottom} fill="transparent" onPointerDown={() => onSelect(null)} />

      {/* 벽 */}
      <rect x={-6} y={-6} width={room.w + 12} height={6} fill={INK} />
      <rect x={-6} y={room.h} width={room.w + 12} height={6} fill={INK} />
      <rect x={-6} y={0} width={6} height={room.h} fill={INK} />
      <rect x={room.w} y={0} width={6} height={room.h} fill={INK} />

      {/* 창문 */}
      {room.window ? <WindowSymbol room={room} /> : null}

      {/* 현관문 여닫이 */}
      <DoorSymbol room={room} sector={sector} blocked={fit.doorBlocked} />

      {/* 콘센트 */}
      {room.outlet ? <OutletSymbol room={room} /> : null}

      {/* 전면 개폐 여유 구역 */}
      {fit.frontZones.map((z) => {
        const item = placed.find((p) => p.slug === z.slug);
        if (!item) return null;
        const sel = selected === z.slug;
        return (
          <g key={`fz-${z.slug}`} data-testid={`front-zone-${z.slug}`}>
            <rect
              x={z.rect.x}
              y={z.rect.y}
              width={z.rect.w}
              height={z.rect.d}
              fill={z.blocked ? "url(#hatch-red)" : sel ? "url(#hatch-amber)" : "none"}
              fillOpacity={z.blocked ? 0.9 : 0.7}
              stroke={z.blocked ? RED : AMBER}
              strokeWidth={sel || z.blocked ? 1.4 : 0.9}
              strokeDasharray="5 4"
            />
            {(sel || z.blocked) && (
              <text
                x={z.rect.x + z.rect.w / 2}
                y={z.rect.y + z.rect.d / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={z.blocked ? RED : AMBER}
              >
                {frontZoneLabel(item.slug)}
              </text>
            )}
          </g>
        );
      })}

      {/* 물체 겹침 해칭 */}
      {fit.overlapRects.map((r, i) => (
        <rect key={`ov-${i}`} x={r.x} y={r.y} width={r.w} height={r.d} fill="url(#hatch-red)" stroke={RED} strokeWidth="1.6" pointerEvents="none" />
      ))}

      {/* 놓인 물건 */}
      {placed.map((p) => {
        const st = fit.itemStatus[p.slug] ?? "ok";
        const sel = selected === p.slug;
        const color = st === "error" ? RED : st === "warn" ? AMBER : INK;
        const edgeColor = sel ? TEAL : color;
        const f = frontVector(p.rot);
        const cx = p.x + p.w / 2;
        const cy = p.y + p.d / 2;
        const name = names[p.slug] ?? p.slug;
        const nameFont = p.w >= 70 ? 12.5 : p.w >= 42 ? (p.d >= 64 ? 11 : 10) : 9.5;
        const maxChars = Math.max(2, Math.floor((p.w - 7) / (nameFont * 0.95)));
        const showInside = p.w >= 34 && p.d >= 22;
        const lines = showInside ? wrapLines(name, maxChars, 3) : [];
        const dims = `${fmt(p.w)}×${fmt(p.d)}`;
        // 정면 표시 선 (문/화면/앉는 쪽)
        let frontLine: { x1: number; y1: number; x2: number; y2: number };
        if (f.y === 1) frontLine = { x1: p.x, y1: p.y + p.d, x2: p.x + p.w, y2: p.y + p.d };
        else if (f.y === -1) frontLine = { x1: p.x, y1: p.y, x2: p.x + p.w, y2: p.y };
        else if (f.x === -1) frontLine = { x1: p.x, y1: p.y, x2: p.x, y2: p.y + p.d };
        else frontLine = { x1: p.x + p.w, y1: p.y, x2: p.x + p.w, y2: p.y + p.d };
        return (
          <g
            key={p.slug}
            data-testid={`item-${p.slug}`}
            data-x={p.x}
            data-y={p.y}
            data-rot={p.rot}
            data-status={st}
            data-selected={sel ? "1" : "0"}
            style={{ cursor: dragging === p.slug ? "grabbing" : "grab" }}
            onPointerDown={(e) => onItemPointerDown(e, p)}
          >
            <rect
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.d}
              fill={st === "error" ? "url(#hatch-red)" : PAPER_ITEM}
              stroke={edgeColor}
              strokeWidth={sel ? 3.4 : 2}
            />
            <line x1={frontLine.x1} y1={frontLine.y1} x2={frontLine.x2} y2={frontLine.y2} stroke={sel ? TEAL : st === "error" ? RED : st === "warn" ? AMBER : TEAL} strokeWidth="4" strokeLinecap="butt" opacity={st === "ok" ? 0.9 : 0.95} />
            {showInside ? (
              <>
                {lines.map((ln, i) => (
                  <text key={i} x={cx} y={cy - (lines.length - 1) * (nameFont * 0.55) + i * nameFont * 1.12 + 2} textAnchor="middle" fontSize={nameFont} fontWeight="700" fill={INK}>
                    {ln}
                  </text>
                ))}
                <text
                  x={cx}
                  y={cy + (lines.length - 1) * (nameFont * 0.55) + (lines.length ? nameFont * 1.28 : 0) + (p.d >= 42 ? 8 : 0)}
                  textAnchor="middle"
                  fontSize={p.w >= 70 ? 10 : 9}
                  fontFamily={MONO}
                  fill={MUTED}
                >
                  {dims}
                </text>
              </>
            ) : (
              <text x={cx} y={cy - p.d / 2 - 6} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={INK}>
                {name.length > 12 ? name.slice(0, 12) + "…" : name}
              </text>
            )}
            {sel &&
              [
                [p.x, p.y],
                [p.x + p.w, p.y],
                [p.x, p.y + p.d],
                [p.x + p.w, p.y + p.d],
              ].map(([hx, hy], i) => <rect key={i} x={hx - 3.5} y={hy - 3.5} width={7} height={7} fill={PAPER} stroke={TEAL} strokeWidth="1.6" />)}
          </g>
        );
      })}

      {/* 바닥 점유율 게이지는 HTML 판정 바에 표시 */}

      {/* 치수선 */}
      <DimensionLines room={room} />

      {/* 스케일 바 */}
      <g transform={`translate(0, ${room.h + 44})`} aria-hidden="true">
        <line x1={0} y1={0} x2={100} y2={0} stroke={INK} strokeWidth="1.2" />
        {[0, 25, 50, 75, 100].map((x) => (
          <line key={x} x1={x} y1={-3} x2={x} y2={3} stroke={INK} strokeWidth={x % 50 === 0 ? 1.4 : 0.8} />
        ))}
        <text x={0} y={11} fontSize="8.5" fontFamily={MONO} fill={MUTED}>
          0
        </text>
        <text x={100} y={11} fontSize="8.5" fontFamily={MONO} fill={MUTED} textAnchor="end">
          100cm
        </text>
      </g>

      {/* 빈 상태 안내 (놓은 물건 0개) */}
      {placed.length === 0 ? (
        <g data-testid="canvas-empty-hint" pointerEvents="none">
          <rect x={room.w / 2 - 112} y={room.h / 2 - 34} width="224" height="68" fill={PAPER} fillOpacity="0.94" stroke={INK} strokeWidth="1.4" strokeDasharray="5 4" />
          <text x={room.w / 2} y={room.h / 2 - 8} textAnchor="middle" fontSize="13" fontWeight="800" fill={INK}>
            아직 놓은 물건이 0개입니다
          </text>
          <text x={room.w / 2} y={room.h / 2 + 14} textAnchor="middle" fontSize="10.5" fill={MUTED}>
            아래 ‘물건 놓기 / 교체’에서 골라 놓아 보세요
          </text>
        </g>
      ) : null}

      {/* 도면 하단 출처 */}
      <text x={room.w} y={room.h + 70} textAnchor="end" fontSize="9.5" fill={MUTED}>
        {weekIso} · 출처: GenRank.com · 단위 cm · 제조사 공식 스펙 기반 대표 규격(구매 전 실측)
      </text>
    </svg>
  );
}

function frontZoneLabel(slug: string): string {
  if (slug === "lg-b182w13") return "문 열림 55cm";
  if (slug === "lg-트롬-오브제컬렉션-워시콤보") return "도어 열림 58cm";
  if (slug === "로보락-s10-maxv-ultra") return "로봇 진입 60cm";
  if (slug.startsWith("시디즈") || slug.startsWith("허먼밀러")) return "앉고 일어남 30cm";
  return "개폐 여유";
}

interface DoorEdge {
  a: { x: number; y: number };
  b: { x: number; y: number };
}

function doorOpening(room: RoomConfig): DoorEdge | null {
  const d = room.door;
  const half = d.width / 2;
  if (d.wall === "bottom") return { a: { x: d.pos - half, y: room.h + 3 }, b: { x: d.pos + half, y: room.h + 3 } };
  if (d.wall === "top") return { a: { x: d.pos - half, y: -3 }, b: { x: d.pos + half, y: -3 } };
  if (d.wall === "left") return { a: { x: -3, y: d.pos - half }, b: { x: -3, y: d.pos + half } };
  return { a: { x: room.w + 3, y: d.pos - half }, b: { x: room.w + 3, y: d.pos + half } };
}

function WindowSymbol({ room }: { room: RoomConfig }) {
  const wdw = room.window;
  if (!wdw) return null;
  const half = wdw.width / 2;
  const s1 = wdw.pos - half;
  const s2 = wdw.pos + half;
  const wall = wdw.wall;
  if (wall === "top" || wall === "bottom") {
    const y = wall === "top" ? -6 : room.h;
    return (
      <g data-testid="window-symbol">
        <rect x={s1} y={y} width={s2 - s1} height={6} fill={PAPER} />
        <line x1={s1} y1={y + 1.5} x2={s2} y2={y + 1.5} stroke={TEAL} strokeWidth="1.3" />
        <line x1={s1} y1={y + 3} x2={s2} y2={y + 3} stroke={TEAL} strokeWidth="1.3" />
        <line x1={s1} y1={y + 4.5} x2={s2} y2={y + 4.5} stroke={TEAL} strokeWidth="1.3" />
        <text x={(s1 + s2) / 2} y={wall === "top" ? y - 4 : y + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={TEAL}>
          창문 {fmt(wdw.width)}cm
        </text>
        {/* 창문 앞 30cm 가림 밴드 */}
        <rect
          x={s1}
          y={wall === "top" ? 0 : room.h - 30}
          width={s2 - s1}
          height={30}
          fill="url(#hatch-teal)"
          stroke={TEAL}
          strokeWidth="0.7"
          strokeDasharray="3 3"
          pointerEvents="none"
        />
      </g>
    );
  }
  const x = wall === "left" ? -6 : room.w;
  return (
    <g data-testid="window-symbol">
      <rect x={x} y={s1} width={6} height={s2 - s1} fill={PAPER} />
      <line x1={x + 1.5} y1={s1} x2={x + 1.5} y2={s2} stroke={TEAL} strokeWidth="1.3" />
      <line x1={x + 3} y1={s1} x2={x + 3} y2={s2} stroke={TEAL} strokeWidth="1.3" />
      <line x1={x + 4.5} y1={s1} x2={x + 4.5} y2={s2} stroke={TEAL} strokeWidth="1.3" />
      <text x={wall === "left" ? x - 6 : x + 12} y={(s1 + s2) / 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={TEAL} transform={`rotate(-90 ${wall === "left" ? x - 6 : x + 12} ${(s1 + s2) / 2})`}>
        창문 {fmt(wdw.width)}cm
      </text>
      <rect
        x={wall === "left" ? 0 : room.w - 30}
        y={s1}
        width={30}
        height={s2 - s1}
        fill="url(#hatch-teal)"
        stroke={TEAL}
        strokeWidth="0.7"
        strokeDasharray="3 3"
        pointerEvents="none"
      />
    </g>
  );
}

function OutletSymbol({ room }: { room: RoomConfig }) {
  const o = room.outlet;
  if (!o) return null;
  let cx = 0;
  let cy = 0;
  if (o.wall === "top") {
    cx = o.pos;
    cy = 8;
  } else if (o.wall === "bottom") {
    cx = o.pos;
    cy = room.h - 8;
  } else if (o.wall === "left") {
    cx = 8;
    cy = o.pos;
  } else {
    cx = room.w - 8;
    cy = o.pos;
  }
  return (
    <g data-testid="outlet-symbol">
      <rect x={cx - 8} y={cy - 8} width={16} height={14} fill="none" stroke={AMBER} strokeWidth="1.1" strokeDasharray="2 2" />
      <circle cx={cx - 3} cy={cy - 1} r="1.6" fill={AMBER} />
      <circle cx={cx + 3} cy={cy - 1} r="1.6" fill={AMBER} />
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="8" fontWeight="700" fill={AMBER}>
        콘센트
      </text>
    </g>
  );
}

function DoorSymbol({ room, sector, blocked }: { room: RoomConfig; sector: DoorSector; blocked: boolean }) {
  const edge = doorOpening(room);
  if (!edge) return null;
  const color = blocked ? RED : TEAL;
  const leafEnd = { x: sector.hinge.x + sector.open.x * sector.r, y: sector.hinge.y + sector.open.y * sector.r };
  return (
    <g data-testid="door-arc" data-blocked={blocked ? "1" : "0"}>
      {/* 벽에 난 문 구멍 */}
      <line x1={edge.a.x} y1={edge.a.y} x2={edge.b.x} y2={edge.b.y} stroke={PAPER} strokeWidth="8" />
      {/* 열림 부채꼴 */}
      <polygon points={sectorPolygon(sector)} fill={blocked ? "url(#hatch-red)" : "url(#hatch-teal)"} stroke={color} strokeWidth="1.2" strokeDasharray="4 3" pointerEvents="none" />
      <path d={arcPath(sector)} fill="none" stroke={color} strokeWidth="1.4" strokeDasharray={sector.swing === "out" ? "3 3" : undefined} pointerEvents="none" />
      {/* 90° 열린 문짝 */}
      <line x1={sector.hinge.x} y1={sector.hinge.y} x2={leafEnd.x} y2={leafEnd.y} stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx={sector.hinge.x} cy={sector.hinge.y} r="2.6" fill={INK} />
      <text
        x={sector.center.x + sector.inward.x * 14}
        y={sector.center.y + sector.inward.y * 14 + (room.door.wall === "top" ? 12 : room.door.wall === "bottom" ? -6 : 0)}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill={color}
        pointerEvents="none"
      >
        현관문 {fmt(sector.width)}cm · {SWING_LABEL[sector.swing]}
      </text>
    </g>
  );
}

function DimensionLines({ room }: { room: RoomConfig }) {
  const y = room.h + 24;
  const x = -30;
  return (
    <g aria-hidden="true">
      {/* 가로 */}
      <line x1={0} y1={y} x2={room.w} y2={y} stroke={MUTED} strokeWidth="1" />
      <line x1={0} y1={y - 5} x2={0} y2={y + 5} stroke={MUTED} strokeWidth="1" />
      <line x1={room.w} y1={y - 5} x2={room.w} y2={y + 5} stroke={MUTED} strokeWidth="1" />
      <text x={room.w / 2} y={y - 5} textAnchor="middle" fontSize="10.5" fontFamily={MONO} fontWeight="700" fill={INK}>
        가로 {fmt(room.w)}cm
      </text>
      {/* 세로 */}
      <line x1={x} y1={0} x2={x} y2={room.h} stroke={MUTED} strokeWidth="1" />
      <line x1={x - 5} y1={0} x2={x + 5} y2={0} stroke={MUTED} strokeWidth="1" />
      <line x1={x - 5} y1={room.h} x2={x + 5} y2={room.h} stroke={MUTED} strokeWidth="1" />
      <text
        x={x - 8}
        y={room.h / 2}
        textAnchor="middle"
        fontSize="10.5"
        fontFamily={MONO}
        fontWeight="700"
        fill={INK}
        transform={`rotate(-90 ${x - 8} ${room.h / 2})`}
      >
        세로 {fmt(room.h)}cm
      </text>
    </g>
  );
}

export type { Rect };
