/**
 * 「기사님이 그냥 돌아갔습니다」 door-check — 통과 계산 · 평면도
 *
 * `judge`, `turn`, `need`, `path`, `draw` 계산과 숫자·문구·판정 규칙을 담는다.
 */

export interface DoorState {
  item: string;
  door: number;
  hall: number;
  room: number;
  pad: number;
  ow: number;
  od: number;
  one: boolean;
  leaf: boolean;
}

export interface ItemLite {
  id: string;
  /** 표시 이름 */
  n: string;
  /** 종류 표시 */
  k: string;
  w: number;
  d: number;
  h?: number;
  slug: string;
  /** 카테고리 표시 라벨 (대형 가전 / TV) */
  cat: string;
  rank: number;
  /** 이 제품이 나온 AI 답변 수 */
  all: number;
  /** 원문 직접 판독: 이 제품 자체의 크기를 말한 답변 수 */
  cm: number;
  entityUrl: string;
  /** 이 제품 순위의 실제 측정 주 (예: 2026-52주) */
  weekIso?: string;
  weekShort?: string;
  weekFull?: string;
  source?: "live" | "snapshot";
  /** 서버 순위 응답에서 왔는지 (직접 입력은 false) */
  ranked: boolean;
}

/** 같은 종류끼리만 대체 모델을 제안한다 (세탁건조기↔세탁건조기, 냉장고↔냉장고, TV↔TV). */
export function kindGroup(k: string): string {
  if (k.includes("세탁")) return "washer";
  if (k.includes("냉장고")) return "fridge";
  if (k.includes("TV")) return "tv";
  return k;
}

export const DEFAULT_STATE: DoorState = {
  item: "washer",
  door: 90,
  hall: 100,
  room: 75,
  pad: 6,
  ow: 60,
  od: 65,
  one: false,
  leaf: true,
};

export const LIM: Record<"door" | "hall" | "room" | "pad" | "ow" | "od", [number, number]> = {
  door: [50, 140],
  hall: [50, 160],
  room: [50, 140],
  pad: [0, 20],
  ow: [10, 250],
  od: [10, 250],
};

export const NAME: Record<string, string> = { door: "현관문", hall: "복도", room: "방문" };

export function r1(x: number): number {
  return Math.round(x * 10) / 10;
}
export function cm(x: number): string {
  return `${r1(x)}cm`;
}

export function curItem(o: DoorState, items: ItemLite[]): ItemLite {
  const i = items.find((x) => x.id === o.item) ?? items[0];
  if (i.id === "own") return { ...i, n: "직접 입력한 제품", w: o.ow, d: o.od };
  return i;
}

/** 직각 코너: 길이 L, 두께 T 인 직사각형이 폭 a → 폭 b 로 돌 수 있는지. 막히면 막히는 각도를 돌려준다. */
export function turn(a: number, b: number, L: number, T: number): number {
  for (let q = 0; q <= 90; q += 0.5) {
    const t = (q * Math.PI) / 180;
    const s = Math.sin(t);
    const c = Math.cos(t);
    if (a * c + b * s - L * s * c < T - 1e-6) return q;
  }
  return -1;
}

export function need(lo: number, ok: (x: number) => boolean): number {
  for (let x = 0; x <= 150; x += 0.1) if (ok(lo + x)) return x;
  return 999;
}

export interface Plan {
  t: "straight" | "slide" | "turn";
  X: number;
  Y: number;
  door?: number;
  hall?: number;
  room?: number;
  corner?: number;
  q?: number;
  nb?: number;
  na?: number;
  bad?: string[];
  sum?: number;
}

export interface JudgeResult {
  t: "straight" | "slide" | "turn";
  X: number;
  Y: number;
  door: number;
  hall: number;
  room: number;
  corner: number;
  q?: number;
  nb?: number;
  na?: number;
  bad: string[];
  sum: number;
  ok: boolean;
  at: string | undefined;
  b: number;
  T: number;
  L: number;
  m: number;
}

export function judge(o: DoorState, items: ItemLite[]): JudgeResult {
  const it = curItem(o, items);
  const m = o.pad;
  const W = it.w + m;
  const D = it.d + m;
  const T = Math.min(W, D);
  const L = Math.max(W, D);
  const b = o.room + (o.leaf ? 0 : 4);
  const a = o.hall;
  const plans: Plan[] = o.one
    ? [{ t: "straight", X: T, Y: L }]
    : [
        { t: "slide", X: W, Y: D },
        { t: "slide", X: D, Y: W },
        { t: "turn", X: T, Y: L },
      ];
  for (const p of plans) {
    p.door = p.X - o.door;
    p.hall = p.X - a;
    p.room = o.one ? -1e3 : p.t === "slide" ? p.Y - b : T - b;
    p.corner = -1e3;
    if (p.t === "turn" && (p.room as number) <= 0 && (p.hall as number) <= 0) {
      const q = turn(a, b, L, T);
      if (q >= 0) {
        p.q = q;
        p.nb = need(b, (x) => turn(a, x, L, T) < 0);
        p.na = need(a, (x) => turn(x, b, L, T) < 0);
        p.corner = Math.min(p.nb, p.na);
      }
    }
    const pv = p as unknown as Record<string, number | undefined>;
    p.bad = (["door", "hall", "room", "corner"] as const).filter((k) => (pv[k] ?? 0) > 1e-6);
    p.sum = p.bad.reduce((s, k) => s + (pv[k] ?? 0), 0);
  }
  const p = plans.reduce((x, y) => ((y.sum as number) < (x.sum as number) - 1e-6 ? y : x));
  const bad = p.bad ?? [];
  return {
    t: p.t,
    X: p.X,
    Y: p.Y,
    door: p.door ?? 0,
    hall: p.hall ?? 0,
    room: p.room ?? 0,
    corner: p.corner ?? -1e3,
    q: p.q,
    nb: p.nb,
    na: p.na,
    bad,
    sum: p.sum ?? 0,
    ok: !bad.length,
    at: bad[0],
    b,
    T,
    L,
    m,
  };
}

export interface Verdict {
  ok: boolean;
  vt: string;
  vs: string;
  /** 1클릭 해결 버튼: [문구, 바꿀 상태] */
  fixes: [string, Partial<DoorState>][];
}

export function verdictOf(o: DoorState, j: JudgeResult, it: ItemLite, items: ItemLite[]): Verdict {
  const gaps: Record<string, number> = { door: -j.door, hall: -j.hall, room: -j.room };
  const min = Object.entries(gaps)
    .filter(([k]) => !(o.one && k === "room"))
    .sort((x, y) => x[1] - y[1])[0];
  let vt = "";
  let vs = "";
  if (j.ok) {
    vt = min[1] < 2 ? "겨우 통과해요" : o.one ? "집 안까지 들어가요" : "방까지 들어가요";
    vs = `가장 좁은 곳은 ${NAME[min[0]]}, 여유는 ${cm(min[1])}예요.`;
  } else if (j.at === "corner") {
    vt = "방으로 꺾다가 걸려요";
    vs =
      [
        (j.na as number) < 150 ? `복도가 ${cm(Math.ceil(o.hall + (j.na as number)))}` : "",
        (j.nb as number) < 150 ? `방문이 ${cm(Math.ceil(j.b + (j.nb as number)))}` : "",
      ]
        .filter(Boolean)
        .join("이거나 ") + "면 돌릴 수 있어요.";
  } else {
    vt = `${NAME[j.at as string]}에서 ${cm(Math.max(0.1, j[j.at as "door" | "hall" | "room" | "corner"] as number))} 걸려요`;
    const n = j.at === "room" && j.t === "slide" ? j.Y : j.X;
    vs = `${o.pad > 2 ? "포장까지" : "여유까지"} ${cm(n)}인데 ${NAME[j.at as string]}은 ${cm(
      j.at === "room" ? j.b : o[j.at as "door" | "hall"],
    )}예요.`.replace("복도은", "복도는");
  }

  const F: [string, Partial<DoorState>][] = [];
  if (!j.ok) {
    const lo = Math.min(o.pad, 2);
    if (!o.one && o.leaf && judge({ ...o, leaf: false }, items).ok) F.push(["방문 문짝을 떼면 통과", { leaf: false }]);
    if (o.pad > 2 && judge({ ...o, pad: lo }, items).ok) F.push(["포장을 풀고 옮기면 통과", { pad: lo }]);
    if (!F.length && !o.one && o.leaf && o.pad > 2 && judge({ ...o, leaf: false, pad: lo }, items).ok)
      F.push(["문짝 떼고 포장도 풀면 통과", { leaf: false, pad: lo }]);
    if (!F.length) {
      const group = kindGroup(it.k);
      for (const x of items) {
        if (!x.ranked || x.id === o.item) continue;
        if (kindGroup(x.k) !== group) continue;
        if (judge({ ...o, item: x.id }, items).ok) F.push([`${x.n} ${x.k}는 통과`, { item: x.id }]);
      }
    }
    if (!F.length) vs += " 더 작은 모델을 고르거나 판매처에 반입 방법을 물어보세요.";
  } else {
    if (!o.leaf) F.push(["문짝 다시 달기", { leaf: true }]);
    F.push(["다시 옮겨 보기", {}]);
  }
  return { ok: j.ok, vt, vs, fixes: F };
}

export function memoOf(o: DoorState, j: JudgeResult, it: ItemLite): string[] {
  const b = [
    `제품: ${it.n} (${cm(it.w)} × ${cm(it.d)})`,
    `현관문 ${cm(o.door)}, 복도 ${cm(o.hall)}${
      o.one ? "" : `, 방문 ${cm(o.room)}${o.leaf ? "" : " (문짝 떼면 약 " + cm(o.room + 4) + ")"}`
    }`,
    j.ok
      ? `포장 여유 ${cm(o.pad)}로 계산하면 통과. 실제 포장 폭을 알려 주세요.`
      : `포장 여유 ${cm(o.pad)}로 계산하면 ${j.at === "corner" ? "꺾는 곳" : NAME[j.at as string]}에서 ${cm(
          Math.max(0.1, j[j.at as "door" | "hall" | "room" | "corner"] as number),
        )} 모자람.`,
    "엘리베이터 문 폭과 계단 폭도 배송 전에 확인해 주세요.",
  ];
  return b;
}

/** 평면도 좌표 */
export const X0 = 52;
export const TOP = 36;
export const WALL = 12;
export const Y1 = 268;

export interface Pt {
  x: number;
  y: number;
  q: number;
}

export function planPath(o: DoorState, j: JudgeResult): Pt[] {
  const a = Math.min(o.hall, 160);
  const cx = X0 + a / 2;
  const pose = (x: number, y: number, q = 0): Pt => ({ x, y, q });
  const P: Pt[] = [pose(cx, Y1 + 20 + j.Y / 2)];
  if (j.at === "door" || j.at === "hall") return [...P, pose(cx, Y1 + (j.at === "door" ? WALL : 0) + j.Y / 2)];
  if (o.one) return [...P, pose(cx, Y1 - WALL - j.Y / 2 - 6), pose(cx, Math.max(TOP + j.Y / 2 + 4, TOP + 70))];
  const end = X0 + a + WALL;
  if (j.t === "slide") {
    const y = TOP + (j.at ? Math.max(j.b, j.Y) / 2 : j.b / 2);
    P.push(pose(cx, y));
    P.push(pose(j.at ? Math.max(cx, X0 + a - j.X / 2) : Math.min(end + j.X / 2 + 20, 392 - j.X / 2), y));
    return P;
  }
  P.push(pose(X0 + j.T / 2, TOP + j.L / 2));
  const stop = j.at ? j.q || 0 : 90;
  for (let q = 0; q <= stop; q += 3) {
    const t = (q * Math.PI) / 180;
    const s = Math.sin(t);
    const c = Math.cos(t);
    P.push(pose(X0 + (j.L * s) / 2 + (j.T * c) / 2, TOP + (j.L * c) / 2 + (j.T * s) / 2, q));
  }
  if (!j.at) P.push(pose(Math.min(end + j.L / 2 + 10, 392 - j.L / 2), TOP + j.T / 2, 90));
  return P;
}

/** 평면도 SVG 내부 마크업 (애니메이션 없는 최종 상태) */
export function planMarkup(o: DoorState, j: JudgeResult, it: ItemLite): string {
  const a = Math.min(o.hall, 160);
  const xr = X0 + a;
  const dw = Math.min(o.door, a);
  const dl = X0 + (a - dw) / 2;
  const b = Math.min(j.b, 220);
  const w = (x: number, y: number, W: number, H: number) =>
    `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#fff"/>`;
  const t = (x: number, y: number, s: string, f = "#fff", z = 14, an = "middle") =>
    `<text x="${x}" y="${y}" fill="${f}" font-size="${z}" font-weight="600" text-anchor="${an}">${s}</text>`;
  let s = `<g font-family="Gothic A1,sans-serif"><rect x="${X0}" y="${TOP}" width="${a}" height="${Y1 - TOP}" fill="#0f45ad"/>`;
  if (!o.one) s += `<rect x="${xr}" y="${TOP}" width="${392 - xr}" height="${Y1 - TOP}" fill="#0f45ad"/>`;
  s +=
    w(X0 - WALL, TOP - WALL, WALL, Y1 - TOP + 2 * WALL) +
    w(X0 - WALL, TOP - WALL, (o.one ? xr + WALL : 392) - X0 + WALL, WALL) +
    w(X0 - WALL, Y1, dl - X0 + WALL, WALL) +
    w(dl + dw, Y1, xr + WALL - dl - dw, WALL);
  s += o.one
    ? w(xr, TOP - WALL, WALL, Y1 - TOP + 2 * WALL)
    : w(xr, TOP + b, WALL, Y1 - TOP - b + WALL) + w(xr, Y1, 392 - xr, WALL) + w(386, TOP - WALL, 6, Y1 - TOP + 2 * WALL);
  s += `<path d="M${dl - 1} ${Y1 + WALL}v${Math.min(dw, 92)}" stroke="#fff" stroke-width="4"/>`;
  if (!o.one && o.leaf) s += `<path d="M${xr + WALL} ${TOP + b + 2}h${Math.min(b, 120)}" stroke="#fff" stroke-width="4"/>`;
  s += t(o.one ? xr + 22 : (xr + WALL + 386) / 2, Y1 - 14, o.one ? "" : "방");
  s += t(dl + dw + 10, Y1 + 34, `현관문 ${cm(o.door)}`, "#fff", 14, "start");
  s += t(X0 - 20, 170, `<tspan>복도 ${cm(o.hall)}</tspan>`).replace(
    "<text ",
    `<text transform="rotate(-90 ${X0 - 20} 170)" `,
  );
  if (!o.one) s += t((xr + WALL + 386) / 2, Y1 - 34, `방문 ${cm(j.b)}`);
  const slim = Math.min(j.X, j.Y) < 45;
  const W = j.X - j.m;
  const H = j.Y - j.m;
  const tag =
    it.id === "washer" ? "세탁기" : it.id === "fridge" ? "냉장고" : it.id === "tv" ? "TV" : "가전";
  s += `<g id="mv"><rect x="${-j.X / 2}" y="${-j.Y / 2}" width="${j.X}" height="${j.Y}" fill="none" stroke="#ffe27a" stroke-width="1.5" stroke-dasharray="5 4"/><rect x="${-W / 2}" y="${-H / 2}" width="${W}" height="${H}" fill="#dba868"/>${
    slim
      ? ""
      : `<rect x="${W > H ? -W / 2 : -5}" y="${W > H ? -5 : -H / 2}" width="${W > H ? W : 10}" height="${W > H ? 10 : H}" fill="#f0cf9d"/><rect x="-22" y="-10" width="44" height="20" fill="#ff4a2e"/><text id="tag" y="4.5" font-size="12" font-weight="800" text-anchor="middle" fill="#1a0500">${tag}</text>`
  }</g><g id="hit">`;
  if (j.at) {
    const v = Math.max(0.1, r1(j[j.at as "door" | "hall" | "room" | "corner"] as number));
    const [hx, hy] =
      j.at === "door" || j.at === "hall" ? [X0 + a / 2, Y1 + WALL / 2] : [xr + WALL / 2, TOP + j.b];
    const bx = Math.min(Math.max(hx + 44, 90), 322);
    const by = j.at === "door" || j.at === "hall" ? hy - 32 : hy + 34;
    s += `<circle cx="${hx}" cy="${hy}" r="9" fill="#ff4a2e" stroke="#fff" stroke-width="3"/><rect x="${bx - 66}" y="${by - 17}" width="132" height="34" rx="3" fill="#ff4a2e"/>`;
    s += t(bx, by + 6, `${v}cm ${j.at === "corner" ? "모자라요" : "걸려요"}`, "#1a0500", 17);
  }
  s += `</g></g>`;
  return s;
}

/** requestAnimationFrame 으로 #mv 를 경로 따라 움직인다. */
export function animatePlan(svg: SVGSVGElement, o: DoorState, j: JudgeResult): () => void {
  const P = planPath(o, j);
  const mv = svg.querySelector("#mv") as SVGGElement | null;
  const hit = svg.querySelector("#hit") as SVGGElement | null;
  if (!mv) return () => {};
  const set = (p: Pt) => mv.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${p.q})`);
  set(P[P.length - 1]);
  const reduce =
    typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (reduce || P.length < 2) {
    if (hit) hit.style.opacity = "1";
    return () => {};
  }
  if (hit) hit.style.opacity = "0";
  const len: number[] = [];
  let tot = 0;
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y) + Math.abs(P[i].q - P[i - 1].q) * 0.6;
    len.push(d);
    tot += d;
  }
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2);
  let raf = 0;
  let t0: number | undefined;
  set(P[0]);
  const step = (n: number) => {
    t0 ??= n;
    const f = Math.min(1, (n - t0) / 1900);
    let d = ease(f) * tot;
    let i = 0;
    while (i < len.length - 1 && d > len[i]) {
      d -= len[i];
      i++;
    }
    const k = len[i] ? Math.min(1, d / len[i]) : 1;
    const A = P[i];
    const B = P[i + 1];
    set({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, q: A.q + (B.q - A.q) * k });
    if (f < 1) raf = requestAnimationFrame(step);
    else if (hit) hit.style.opacity = "1";
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
