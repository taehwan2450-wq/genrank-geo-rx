import type { WikiDay } from "@/lib/bubble";

/**
 * 최근 30일 위키 조회수 미니 스파크라인(SVG, 서버 렌더 — JS 불필요).
 * 색은 부모의 currentColor 를 따른다.
 */
export function Sparkline({ days, label }: { days: WikiDay[]; label: string }) {
  const W = 320;
  const H = 64;
  const PAD_TOP = 8;
  const PAD_BOTTOM = 4;
  const n = days.length;
  if (n === 0) {
    return (
      <div className="flex h-16 items-center justify-center border border-dashed border-stone-300 text-[11px] text-stone-500">
        일별 조회수 데이터 없음
      </div>
    );
  }
  const values = days.map((d) => d.views);
  const max = Math.max(1, ...values);
  const innerH = H - PAD_TOP - PAD_BOTTOM;
  const xy = days.map((d, i) => {
    const x = n === 1 ? W / 2 : (i / (n - 1)) * W;
    const y = PAD_TOP + innerH - (d.views / max) * innerH;
    return { x, y };
  });
  const line = xy.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;
  const peakIdx = values.indexOf(Math.max(...values));
  const peak = days[peakIdx];
  const last = days[n - 1];
  const first = days[0];

  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-16 w-full overflow-visible"
        role="img"
        aria-label={`${label} 최근 ${n}일 위키 조회수 추이. 최고 ${peak.date} ${peak.views}회, 마지막 ${last.date} ${last.views}회.`}
      >
        <line x1="0" y1={H - 0.5} x2={W} y2={H - 0.5} stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
        <path d={area} fill="currentColor" fillOpacity="0.08" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <circle cx={xy[peakIdx].x} cy={xy[peakIdx].y} r="2.4" fill="currentColor" />
        <circle cx={xy[n - 1].x} cy={xy[n - 1].y} r="2.4" fill="currentColor" />
      </svg>
      <figcaption className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 font-mono text-[10px] leading-none text-stone-500">
        <span>
          {first.date.slice(5).replace("-", ".")} → {last.date.slice(5).replace("-", ".")} · 30일
        </span>
        <span>
          최고 {peak.date.slice(5).replace("-", ".")} <strong className="font-bold text-stone-800">{peak.views.toLocaleString("ko-KR")}회</strong> · 최근 {last.views.toLocaleString("ko-KR")}회
        </span>
      </figcaption>
    </figure>
  );
}
