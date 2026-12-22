"use client";

import type { ReceiptRow } from "@/lib/bubble";

/**
 * v11 「거품 판독 저울」 — 한쪽 접시에 AI 6곳 추천 무게, 다른 쪽 접시에
 * 한국어 위키 30일 실제 조회수 무게를 올려 실시간으로 기울이는 저울 SVG.
 * - 기울기: 격차(대중 순위 − AI 순위) × 1.35°, 최대 ±16°.
 *   +격차(AI 과대 추천)면 AI 쪽 접시가 내려가고, −격차(보석)면 사람들 쪽이 내려간다.
 * - 접시(Pan)는 수평을 유지하도록 빔 끝점 위치만큼 평행이동한다(스프링 이징).
 */

const PIVOT = { x: 240, y: 112 };
const ARM = 160;
const LEFT_X = PIVOT.x - ARM; // 80
const RIGHT_X = PIVOT.x + ARM; // 400

function formatViewsKo(n: number | null): string {
  if (n === null) return "–";
  return `${n.toLocaleString("ko-KR")}회`;
}

function tiltOf(row: ReceiptRow): number {
  if (row.gap === null) return 0;
  return Math.max(-16, Math.min(16, row.gap * 1.35));
}

function verdictLabel(row: ReceiptRow): string {
  if (row.verdict === "bubble") return "거품 경보";
  if (row.verdict === "gem") return "과소평가 보석";
  if (row.verdict === "fair") return "균형";
  return "집계 제외";
}

function PanContent({ side, row }: { side: "ai" | "ppl"; row: ReceiptRow }) {
  const x = side === "ai" ? LEFT_X : RIGHT_X;
  const viewsLabel = formatViewsKo(row.totalViews);
  const viewsSize = viewsLabel.length >= 7 ? 12 : viewsLabel.length >= 6 ? 13.5 : 15;
  return (
    <g>
      {/* 쇠사슬 3줄 */}
      <line x1={x} y1={PIVOT.y} x2={x - 50} y2={230} stroke="#1c1917" strokeWidth="1.3" strokeOpacity="0.7" />
      <line x1={x} y1={PIVOT.y} x2={x + 50} y2={230} stroke="#1c1917" strokeWidth="1.3" strokeOpacity="0.7" />
      <line x1={x} y1={PIVOT.y} x2={x} y2={228} stroke="#1c1917" strokeWidth="1.3" strokeOpacity="0.5" />
      {/* 접시 */}
      <path
        d={`M${x - 52},230 L${x + 52},230 Q${x + 44},264 ${x},268 Q${x - 44},264 ${x - 52},230 Z`}
        fill="#e9e3d4"
        stroke="#1c1917"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line x1={x - 52} y1={230} x2={x + 52} y2={230} stroke="#1c1917" strokeWidth="2.6" />
      {/* 무게추 */}
      <rect x={x - 28} y={178} width="56" height="52" rx="1.5" fill="#fbf9f3" stroke="#1c1917" strokeWidth="2" />
      <rect x={x - 7} y={168} width="14" height="10" fill="#1c1917" />
      <line x1={x - 28} y1={188} x2={x + 28} y2={188} stroke="#1c1917" strokeWidth="1" strokeOpacity="0.35" />
      <text
        x={x}
        y={202}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill="#57534e"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        {side === "ai" ? "AI 6곳" : "위키 30일"}
      </text>
      <text
        x={x}
        y={222}
        textAnchor="middle"
        fontSize={side === "ai" ? 17 : viewsSize}
        fontWeight="900"
        fill="#1c1917"
        style={{ fontFamily: side === "ai" ? "var(--font-sans)" : "var(--font-mono)" }}
      >
        {side === "ai" ? `${row.aiRank}위` : viewsLabel}
      </text>
    </g>
  );
}

export function BalanceScale({ row }: { row: ReceiptRow }) {
  const tilt = tiltOf(row);
  // SVG rotate(+deg)는 시계방향 = 왼쪽이 들림. AI 쪽이 무거우면(+, 거품) 왼쪽이 내려가야 하므로 음수.
  const rot = -tilt;
  const rad = (rot * Math.PI) / 180;
  const leftEnd = { x: PIVOT.x - ARM * Math.cos(rad), y: PIVOT.y - ARM * Math.sin(rad) };
  const rightEnd = { x: PIVOT.x + ARM * Math.cos(rad), y: PIVOT.y + ARM * Math.sin(rad) };
  const leftDx = leftEnd.x - LEFT_X;
  const leftDy = leftEnd.y - PIVOT.y;
  const rightDx = rightEnd.x - RIGHT_X;
  const rightDy = rightEnd.y - PIVOT.y;

  const spring = "transform 820ms cubic-bezier(.34,1.56,.64,1)";
  const gapAbs = row.gap === null ? 0 : Math.abs(row.gap);
  const dirWord = row.gap === null ? "" : row.gap > 0 ? "AI 쪽이" : row.gap < 0 ? "사람들 쪽이" : "";
  const aria =
    row.gap === null
      ? `${row.name}: 위키 조회수 집계 제외 — ${verdictLabel(row)}`
      : `실측 저울: AI 6곳 추천 ${row.aiRank}위 vs 한국어 위키 30일 ${formatViewsKo(row.totalViews)}·대중 ${row.publicRank}위. ${dirWord} ${gapAbs}계단 무거움 — ${verdictLabel(row)}`;

  return (
    <svg
      viewBox="0 0 480 372"
      role="img"
      aria-label={aria}
      data-testid="balance-scale"
      data-tilt={tilt.toFixed(1)}
      className="block h-auto w-full select-none overflow-visible"
    >
      {/* 받침·기둥 */}
      <line x1="128" y1="352" x2="352" y2="352" stroke="#1c1917" strokeWidth="1.5" strokeOpacity="0.35" />
      <path d="M204 352 L276 352 L264 330 L216 330 Z" fill="#1c1917" />
      <rect x="231" y="138" width="18" height="193" fill="#fbf9f3" stroke="#1c1917" strokeWidth="2" />
      <line x1="240" y1="146" x2="240" y2="326" stroke="#1c1917" strokeWidth="1" strokeOpacity="0.28" />
      {[176, 202, 228, 254, 280, 306].map((y) => (
        <line key={y} x1="249" y1={y} x2="255" y2={y} stroke="#1c1917" strokeWidth="1" strokeOpacity="0.4" />
      ))}
      <path d="M225 140 L255 140 L240 116 Z" fill="#fbf9f3" stroke="#1c1917" strokeWidth="2" strokeLinejoin="round" />

      {/* 수평 기준 점선 */}
      <line x1="44" y1="112" x2="436" y2="112" stroke="#1c1917" strokeWidth="1" strokeDasharray="2 5" strokeOpacity="0.22" />

      {/* 빔 (pivot 기준 회전) */}
      <g
        data-testid="scale-beam"
        style={{ transform: `rotate(${rot}deg)`, transformOrigin: "240px 112px", transition: spring }}
      >
        <rect x="66" y="108.5" width="348" height="7" rx="1" fill="#1c1917" />
        <line x1="92" y1="119" x2="388" y2="119" stroke="#1c1917" strokeWidth="1" strokeOpacity="0.3" />
        <circle cx={LEFT_X} cy="112" r="5.5" fill="#1c1917" />
        <circle cx={RIGHT_X} cy="112" r="5.5" fill="#1c1917" />
        <circle cx="240" cy="112" r="11.5" fill="#fbf9f3" stroke="#1c1917" strokeWidth="2.4" />
        <circle cx="240" cy="112" r="3.6" fill="#1c1917" />
      </g>

      {/* 왼쪽 접시: AI 6곳 추천 무게 */}
      <g
        data-testid="scale-pan-ai"
        style={{ transform: `translate(${leftDx.toFixed(2)}px, ${leftDy.toFixed(2)}px)`, transition: spring }}
      >
        <PanContent side="ai" row={row} />
      </g>

      {/* 오른쪽 접시: 사람들(한국어 위키 30일 조회수) 무게 */}
      <g
        data-testid="scale-pan-ppl"
        style={{ transform: `translate(${rightDx.toFixed(2)}px, ${rightDy.toFixed(2)}px)`, transition: spring }}
      >
        <PanContent side="ppl" row={row} />
      </g>

      {/* 기울기 표시: 무거운 쪽 화살촉 */}
      {tilt !== 0 && (
        <g
          style={{ transform: `rotate(${rot}deg)`, transformOrigin: "240px 112px", transition: spring }}
          opacity="0.9"
        >
          <path
            d={tilt > 0 ? "M52 112 l12 -6 v12 Z" : "M428 112 l-12 -6 v12 Z"}
            fill={row.verdict === "gem" ? "var(--gem)" : "var(--bubble)"}
          />
        </g>
      )}
    </svg>
  );
}
