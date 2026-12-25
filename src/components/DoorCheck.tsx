"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_STATE,
  LIM,
  animatePlan,
  cm,
  curItem,
  judge,
  memoOf,
  planMarkup,
  verdictOf,
  type DoorState,
  type ItemLite,
} from "@/lib/door-calc";
import { doorProductPath } from "@/lib/door-products";
import type { LiveAudit } from "@/lib/live-audit";
import { nextMeasurementWeek } from "@/lib/week";
import { buildNextWeekIcs, drawShareCard, type ShareCardData } from "@/lib/share-card";
import LiveAuditCard, { fmtKst } from "@/components/LiveAuditCard";

export interface DoorStatData {
  meta: { answersOk: number };
  passage: {
    headline: number;
    widthOnly: number;
    widthTerms: Record<string, number>;
    banip: number;
    listSixUnion: number;
    strictTongro: number;
  };
  doorOpen: number;
}

type NumKey = "door" | "hall" | "room" | "pad" | "ow" | "od";

const LS_STATE = "door1";
const LS_BASKET = "door-basket-v1";
const BASKET_MAX = 3;

function clampNum(k: NumKey, v: number): number {
  const [lo, hi] = LIM[k];
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}

function normText(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

/** URL 쿼리(`?e=80&h=90&r=75&p=6&i=fridge`)에서 상태를 읽는다. 없거나 이상한 값은 무시. */
function stateFromQuery(sp: URLSearchParams, base: DoorState): Partial<DoorState> {
  const num = (key: string, k: NumKey): number | undefined => {
    const raw = sp.get(key);
    if (raw === null || raw === "") return undefined;
    const v = parseFloat(raw);
    if (!Number.isFinite(v)) return undefined;
    return clampNum(k, v);
  };
  const out: Partial<DoorState> = {};
  const e = num("e", "door");
  if (e !== undefined) out.door = e;
  const h = num("h", "hall");
  if (h !== undefined) out.hall = h;
  const r = num("r", "room");
  if (r !== undefined) out.room = r;
  const p = num("p", "pad");
  if (p !== undefined) out.pad = p;
  const ow = num("ow", "ow");
  if (ow !== undefined) out.ow = ow;
  const od = num("od", "od");
  if (od !== undefined) out.od = od;
  const i = sp.get("i");
  if (i) out.item = i;
  if (sp.get("one") === "1") out.one = true;
  if (sp.get("one") === "0") out.one = false;
  if (sp.get("leaf") === "0") out.leaf = false;
  if (sp.get("leaf") === "1") out.leaf = true;
  void base;
  return out;
}

function NumField({
  k,
  id,
  value,
  onPut,
}: {
  k: NumKey;
  id?: string;
  value: number;
  onPut: (v: number) => number;
}) {
  return (
    <div className="num" data-n={k}>
      <button type="button" aria-label="1 줄이기" onClick={() => onPut(value - 1)}>
        −
      </button>
      <input
        key={`${k}-${value}`}
        id={id ?? k}
        type="number"
        inputMode="decimal"
        step="0.5"
        defaultValue={value}
        onBlur={(e) => {
          const val = parseFloat(e.currentTarget.value);
          const next = onPut(isFinite(val) ? val : value);
          e.currentTarget.value = String(next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      <button type="button" aria-label="1 늘리기" onClick={() => onPut(value + 1)}>
        +
      </button>
    </div>
  );
}

export interface DoorCheckProps {
  items: ItemLite[];
  data: DoorStatData;
  /** GenRank API v2 실시간 답변 집계 (서버에서 계산) */
  live: LiveAudit;
  /** 현재 순위 측정 주 시작일 (YYYY-MM-DD) — 다음 측정 주 .ics 알림에 쓴다 */
  weekStart: string;
  /** 제품·카테고리·질문 페이지에서 미리 선택할 제품 id */
  initialItem?: string;
  heading?: { h1: string; lead: string };
  /** 제품 페이지처럼 제품 선택 UI를 숨기고 initialItem 으로 고정 */
  hideItemPicker?: boolean;
  /** 첫 화면 하단 데이터 섹션 표시 여부 */
  showData?: boolean;
  /** AI 답변 누락률 실시간 카드 표시 여부 (첫 화면) */
  showLiveCard?: boolean;
}

export default function DoorCheck({
  items,
  data,
  live: liveProp,
  weekStart,
  initialItem,
  heading,
  hideItemPicker = false,
  showData = true,
  showLiveCard = false,
}: DoorCheckProps) {
  const fixedItem = hideItemPicker ? initialItem : undefined;
  const [st, setSt] = useState<DoorState>(() => ({
    ...DEFAULT_STATE,
    ...(initialItem ? { item: initialItem } : {}),
  }));
  const [live, setLive] = useState<LiveAudit>(liveProp);
  const [tick, setTick] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [copyLabel, setCopyLabel] = useState("메모 복사");
  const [linkLabel, setLinkLabel] = useState("공유 링크 복사");
  const [fallback, setFallback] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);

  // ── 새 기능 상태: 검색 · 비교함 · 저장 초기화 · 공유 카드 ─────────────────
  const [query, setQuery] = useState("");
  const [basket, setBasket] = useState<string[]>([]);
  const [basketMsg, setBasketMsg] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState<string | null>(null);
  const [icsLabel, setIcsLabel] = useState("다음 측정 주 알림 .ics");
  const [cardOpen, setCardOpen] = useState(false);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [cardErr, setCardErr] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 마운트 1회: URL 쿼리(공유 링크) → localStorage('door1') 순으로 초기 상태를 맞춘다.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let fromUrl: Partial<DoorState> = {};
    try {
      fromUrl = stateFromQuery(new URLSearchParams(window.location.search), DEFAULT_STATE);
    } catch {
      fromUrl = {};
    }
    try {
      const saved = JSON.parse(localStorage.getItem(LS_STATE) || "null");
      if (saved && typeof saved === "object") {
        setSt(() => {
          const next: DoorState = { ...DEFAULT_STATE };
          if (!initialItem && typeof saved.item === "string" && items.some((i) => i.id === saved.item)) next.item = saved.item;
          else if (initialItem) next.item = initialItem;
          next.door = clampNum("door", Number(saved.door));
          next.hall = clampNum("hall", Number(saved.hall));
          next.room = clampNum("room", Number(saved.room));
          next.pad = clampNum("pad", Number(saved.pad));
          next.ow = clampNum("ow", Number(saved.ow));
          next.od = clampNum("od", Number(saved.od));
          if (typeof saved.one === "boolean") next.one = saved.one;
          if (typeof saved.leaf === "boolean") next.leaf = saved.leaf;
          // 공유 URL 쿼리가 있으면 그 값이 우선한다.
          if (fromUrl.item && !fixedItem && items.some((i) => i.id === fromUrl.item)) next.item = fromUrl.item;
          if (fromUrl.door !== undefined) next.door = fromUrl.door;
          if (fromUrl.hall !== undefined) next.hall = fromUrl.hall;
          if (fromUrl.room !== undefined) next.room = fromUrl.room;
          if (fromUrl.pad !== undefined) next.pad = fromUrl.pad;
          if (fromUrl.ow !== undefined) next.ow = fromUrl.ow;
          if (fromUrl.od !== undefined) next.od = fromUrl.od;
          if (fromUrl.one !== undefined) next.one = fromUrl.one;
          if (fromUrl.leaf !== undefined) next.leaf = fromUrl.leaf;
          return next;
        });
      } else if (Object.keys(fromUrl).length) {
        setSt(() => {
          const next: DoorState = { ...DEFAULT_STATE, ...(initialItem ? { item: initialItem } : {}) };
          if (fromUrl.item && !fixedItem && items.some((i) => i.id === fromUrl.item)) next.item = fromUrl.item;
          if (fromUrl.door !== undefined) next.door = fromUrl.door;
          if (fromUrl.hall !== undefined) next.hall = fromUrl.hall;
          if (fromUrl.room !== undefined) next.room = fromUrl.room;
          if (fromUrl.pad !== undefined) next.pad = fromUrl.pad;
          if (fromUrl.ow !== undefined) next.ow = fromUrl.ow;
          if (fromUrl.od !== undefined) next.od = fromUrl.od;
          if (fromUrl.one !== undefined) next.one = fromUrl.one;
          if (fromUrl.leaf !== undefined) next.leaf = fromUrl.leaf;
          return next;
        });
      }
    } catch {
      /* 저장본 없음/손상 → 기본값 */
    }
    try {
      const rawBasket = JSON.parse(localStorage.getItem(LS_BASKET) || "[]");
      if (Array.isArray(rawBasket)) {
        const ids = rawBasket.filter((x): x is string => typeof x === "string" && items.some((i) => i.id === x && i.ranked));
        const uniq = Array.from(new Set(ids)).slice(0, BASKET_MAX);
        if (uniq.length) setBasket(uniq);
      }
    } catch {
      /* 비교함 저장본 없음 */
    }
    setHydrated(true);
    setTick((t) => t + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // 문 치수 자동 저장
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_STATE, JSON.stringify(st));
    } catch {
      /* 저장 불가 환경 무시 */
    }
  }, [st, hydrated]);

  // 후보 가전 비교함 저장
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_BASKET, JSON.stringify(basket));
    } catch {
      /* 저장 불가 환경 무시 */
    }
  }, [basket, hydrated]);

  // 공유 가능한 URL 쿼리 동기화 (?e=90&h=100&r=75&p=6&i=washer)
  useEffect(() => {
    if (!hydrated) return;
    try {
      const sp = new URLSearchParams();
      sp.set("e", String(st.door));
      sp.set("h", String(st.hall));
      sp.set("r", String(st.room));
      sp.set("p", String(st.pad));
      if (!fixedItem) sp.set("i", st.item);
      if (st.one) sp.set("one", "1");
      if (!st.leaf) sp.set("leaf", "0");
      if (st.item === "own") {
        sp.set("ow", String(st.ow));
        sp.set("od", String(st.od));
      }
      const next = `${window.location.pathname}?${sp.toString()}${window.location.hash}`;
      window.history.replaceState(window.history.state, "", next);
    } catch {
      /* URL 동기화 실패 무시 */
    }
  }, [st, hydrated, fixedItem]);

  const it = curItem(st, items);
  const j = useMemo(() => judge(st, items), [st, items]);
  const v = useMemo(() => verdictOf(st, j, it, items), [st, j, it, items]);
  const memo = useMemo(() => memoOf(st, j, it), [st, j, it]);
  const markup = useMemo(() => planMarkup(st, j, it), [st, j, it]);
  const gaps: Record<string, number> = { door: -j.door, hall: -j.hall, room: -j.room };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    return animatePlan(svg, st, j);
  }, [st, j, tick]);

  useEffect(() => {
    if (fallback !== null && fallbackRef.current) {
      fallbackRef.current.select();
    }
  }, [fallback]);

  const update = (patch: Partial<DoorState>) => {
    setSt((p) => ({ ...p, ...patch }));
    setTick((t) => t + 1);
  };

  const putNum = (k: NumKey, val: number) => {
    const clamped = clampNum(k, val);
    setSt((p) => ({ ...p, [k]: clamped, ...(k === "room" ? { leaf: true } : {}) }));
    setTick((t) => t + 1);
    return clamped;
  };

  const copyText = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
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
  };

  const onCopy = async () => {
    const s = ["[가전 반입 확인]", ...memoOf(st, j, it)].join("\n");
    const ok = await copyText(s);
    if (ok) {
      setFallback(null);
      setCopyLabel("복사했어요");
    } else {
      setFallback(s);
      setCopyLabel("아래 글을 복사하세요");
    }
    window.setTimeout(() => setCopyLabel("메모 복사"), 2500);
  };

  const onCopyLink = async () => {
    const ok = await copyText(window.location.href);
    setLinkLabel(ok ? "링크를 복사했어요" : "주소창의 주소를 복사하세요");
    window.setTimeout(() => setLinkLabel("공유 링크 복사"), 2500);
  };

  const onResetSaved = () => {
    try {
      localStorage.removeItem(LS_STATE);
    } catch {
      /* 무시 */
    }
    setSt({ ...DEFAULT_STATE, ...(fixedItem ? { item: fixedItem } : {}) });
    setTick((t) => t + 1);
    setResetMsg("저장을 지우고 기본값(현관문 90 · 복도 100 · 방문 75cm)으로 돌렸어요");
    window.setTimeout(() => setResetMsg(null), 4000);
  };

  const onIcs = () => {
    const ws = live.ok && live.source === "live" ? live.weekStart : weekStart;
    const nw = nextMeasurementWeek(ws);
    if (!nw) return;
    const ics = buildNextWeekIcs({
      basisDate: nw.basisDate,
      isoLabel: nw.isoLabel,
      url: window.location.origin + window.location.pathname,
      productName: it.n,
    });
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "door-check-next-week.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setIcsLabel(`${nw.basisDate} 다시 확인 알림 저장됨`);
    window.setTimeout(() => setIcsLabel("다음 측정 주 알림 .ics"), 3500);
  };

  const liveP = live.ok && live.source === "live" ? live.products[it.slug] ?? null : null;
  const liveWeek = live.ok && live.source === "live" ? live : null;

  const openShareCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      await document.fonts.ready;
    } catch {
      /* 폰트 로드 대기 실패해도 시스템 폰트로 그린다 */
    }
    const liveLine = liveWeek
      ? `이번 주 GenRank AI 답변 ${liveWeek.answerCount}편 중 반입 치수를 말한 답변 ${liveWeek.headline}편 — ${liveWeek.missingPct}% 누락`
      : "실시간 API 응답 없음 — 저장본 측정 주 기준으로 계산";
    const productLine = liveP
      ? `이 제품이 나온 이번 주 답변 ${liveP.mentions}편 중 이 제품 크기 언급 ${liveP.sizeMentions}편`
      : `4주 실측: 이 제품이 나온 답변 ${it.all}편 중 크기 언급 ${it.cm}편`;
    const cd: ShareCardData = {
      productName: it.n,
      productKind: it.k,
      dims: `가로 ${cm(it.w)} × 깊이 ${cm(it.d)}${it.h ? ` × 높이 ${cm(it.h)}` : ""}`,
      pass: j.ok,
      verdictTitle: v.vt,
      verdictSub: v.vs,
      fixes: j.ok ? [] : v.fixes.map((f) => f[0]).slice(0, 3),
      door: st.door,
      hall: st.hall,
      room: st.room,
      pad: st.pad,
      oneRoom: st.one,
      leafRemoved: !st.leaf,
      liveLine,
      productLine,
      allLine: `4주 전체 ${data.meta.answersOk.toLocaleString("en-US")}편 중 ${data.passage.headline}편`,
      weekLabel: `측정 주 ${liveWeek ? liveWeek.weekShort : it.weekIso ?? weekStart} · 출처: GenRank.com`,
      sourceLine: `GenRank.com · ${window.location.host} · 포장·손 여유 ${st.pad}cm 기준`,
      url: window.location.origin,
    };
    drawShareCard(canvas, cd);
    canvas.toBlob((blob) => {
      if (!blob) {
        setCardErr("카드를 만들지 못했어요. 다시 시도해 주세요.");
        return;
      }
      setCardErr(null);
      setCardUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      setCardOpen(true);
    }, "image/png");
  };

  const rankedItems = items.filter((i) => i.ranked);
  // 첫 화면에는 제품 버튼 4개만 보여 주고 나머지는 '더 보기'로 펼친다. 고른 제품은 항상 보이게 둔다.
  const q = normText(query.trim());
  const searchMatches = q
    ? rankedItems.filter((i) => normText(i.n).includes(q) || normText(i.k).includes(q) || normText(i.cat).includes(q))
    : null;
  const visibleRanked = searchMatches
    ? searchMatches
    : showAll
      ? rankedItems
      : rankedItems.filter((i, idx) => idx < 4 || i.id === st.item);
  const hiddenCount = rankedItems.length - visibleRanked.length;
  const canExpand = rankedItems.length > 4;
  const ownItemLite = items.find((i) => i.id === "own");
  // 제품마다 반복하던 측정 주 문구는 목록 위에 한 번만 쓴다.
  const weekLine = Array.from(new Set(rankedItems.map((i) => i.weekShort ?? i.weekIso ?? "").filter(Boolean))).join(" · ");

  // 비교함
  const inBasket = basket.includes(st.item);
  const rankedSelected = rankedItems.some((i) => i.id === st.item);
  const basketFull = basket.length >= BASKET_MAX;
  const addToBasket = () => {
    if (!rankedSelected) return;
    if (inBasket) return;
    if (basketFull) {
      setBasketMsg("비교함은 최대 3개까지 담을 수 있어요. 하나를 빼고 다시 담아 주세요.");
      return;
    }
    setBasketMsg(null);
    setBasket([...basket, st.item]);
  };
  const removeFromBasket = (id: string) => {
    setBasketMsg(null);
    setBasket(basket.filter((x) => x !== id));
  };

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="head">
            <p className="kicker concept" data-testid="concept-kicker">
              AI 추천 답변의 반입 치수 누락률 진단 · 기사님께 보낼 1장 반입 확인 카드
            </p>
            <h1>{heading?.h1 ?? "기사님이 그냥 돌아갔습니다"}</h1>
            <p className="lead">{heading?.lead ?? "AI가 추천한 가전, 우리 집 문은 통과할까요?"}</p>
          </div>
          <div className="plan">
            <svg
              id="plan"
              ref={svgRef}
              viewBox="0 0 400 392"
              role="img"
              aria-label={`평면도. ${v.vt}`}
              dangerouslySetInnerHTML={{ __html: markup }}
            />
          </div>
          <div className="side">
            <div className={"verdict" + (v.ok ? "" : " no")} id="verdict" aria-live="polite">
              <b id="vt">{v.vt}</b>
              <p id="vs">{v.vs}</p>
              <div className="fix" id="fix">
                {v.fixes.map(([label, changes], idx) => (
                  <button key={idx} type="button" onClick={() => update(changes)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {it.ranked ? (
              <p className="ai-line" data-testid="verdict-ai-stat" data-live={liveP ? "live" : live.ok ? live.source : "error"}>
                {liveP && liveWeek ? (
                  <>
                    이 제품이 나온 이번 주 AI 답변 <b>{liveP.mentions}편</b> 중 이 제품 자체 크기를 말한 답변 <b>{liveP.sizeMentions}편</b> ·{" "}
                    <a href={it.entityUrl} target="_blank" rel="noopener noreferrer">
                      GenRank 원문 보기 ↗
                    </a>
                    <span className="ai-week" data-testid="verdict-ai-week">
                      {" "}
                      · 측정 주 {liveWeek.weekIso} (실시간 API 응답 · {fmtKst(liveWeek.at)}) · 4주 저장본 {it.all}편 중 {it.cm}편
                    </span>
                  </>
                ) : live.ok && live.source === "empty" ? (
                  <>
                    이번 주 GenRank 응답이 비어 있어 저장본 기준(4주) 이 제품이 나온 답변 <b>{it.all}편</b> 중 크기 <b>{it.cm}편</b> ·{" "}
                    <a href={it.entityUrl} target="_blank" rel="noopener noreferrer">
                      GenRank 원문 보기 ↗
                    </a>
                    <span className="ai-week" data-testid="verdict-ai-week">
                      {" "}
                      · 측정 주 {it.weekIso} (저장본)
                    </span>
                  </>
                ) : (
                  <>
                    실시간 API 응답을 불러오지 못해 저장본 기준(4주) 이 제품이 나온 답변 <b>{it.all}편</b> 중 크기 <b>{it.cm}편</b> ·{" "}
                    <a href={it.entityUrl} target="_blank" rel="noopener noreferrer">
                      GenRank 원문 보기 ↗
                    </a>
                    <span className="ai-week" data-testid="verdict-ai-week">
                      {" "}
                      · 측정 주 {it.weekIso} (저장본)
                    </span>
                  </>
                )}
              </p>
            ) : null}
            <div className="cta-row">
              <button type="button" className="cta-card" id="share-card" data-testid="share-card-btn" onClick={openShareCard}>
                기사님께 보낼 반입 확인 카드 (PNG)
              </button>
              <button type="button" className="cta-ghost" id="share-link" data-testid="share-link-btn" onClick={onCopyLink}>
                {linkLabel}
              </button>
            </div>
            {cardErr ? (
              <p className="ai-line" role="alert">
                {cardErr}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      {showLiveCard ? <LiveAuditCard live={live} onUpdate={setLive} /> : null}

      <main>
        <div className="wrap set">
          <section>
            {hideItemPicker ? null : (
              <>
                <h2>무엇을 들이나요?</h2>
                {weekLine ? (
                  <p className="items-week" data-testid="items-week">
                    제품 순위 측정 주: <b>{weekLine}</b>
                  </p>
                ) : null}
                <div className="search-row">
                  <label htmlFor="item-search" className="sr-only">
                    제품 검색
                  </label>
                  <input
                    id="item-search"
                    type="search"
                    inputMode="search"
                    placeholder="제품 이름으로 찾기 (예: 냉장고, TV, 워시콤보)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                  />
                  {query ? (
                    <button type="button" id="search-clear" onClick={() => setQuery("")}>
                      지우기
                    </button>
                  ) : null}
                </div>
                {rankedItems.length === 0 ? (
                  <div className="empty-box" data-testid="items-empty" role="status">
                    <b>추천 제품 목록이 비어 있어요.</b>
                    <p>GenRank 순위 응답에 이번 주 제품이 없어요. 아래 [직접 입력]으로 가로·깊이를 넣으면 그대로 계산할 수 있어요.</p>
                  </div>
                ) : null}
                {searchMatches && searchMatches.length === 0 ? (
                  <div className="empty-box" data-testid="search-empty" role="status">
                    <b>‘{query.trim()}’에 맞는 제품이 없어요.</b>
                    <p>다른 말로 찾아보거나(예: 냉장고·세탁·TV) [직접 입력]으로 가로·깊이를 넣어 계산해 보세요.</p>
                    <button type="button" id="search-clear-2" onClick={() => setQuery("")}>
                      검색 지우기
                    </button>
                  </div>
                ) : null}
                <div className="items" id="items">
                  {visibleRanked.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      data-i={i.id}
                      data-product="true"
                      aria-pressed={i.id === st.item}
                      onClick={() => update({ item: i.id })}
                    >
                      <b>{i.n}</b>
                      <span>
                        {i.k}
                        {i.rank ? `, ${i.cat} ${i.rank}위` : ""}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="items-more">
                  {!searchMatches && canExpand ? (
                    <button
                      id="items-more"
                      type="button"
                      aria-expanded={showAll}
                      aria-controls="items"
                      onClick={() => setShowAll((s) => !s)}
                    >
                      {showAll ? "접기" : `더 보기 (${hiddenCount}개 제품)`}
                    </button>
                  ) : null}
                  {ownItemLite && !searchMatches ? (
                    <button
                      id="own-btn"
                      type="button"
                      data-i="own"
                      aria-pressed={st.item === "own"}
                      onClick={() => update({ item: "own" })}
                    >
                      <b>{ownItemLite.n}</b>
                      <span>{ownItemLite.k}</span>
                    </button>
                  ) : null}
                </div>
                <div id="own" hidden={st.item !== "own"}>
                  <div className="row">
                    <label htmlFor="ow">
                      <b>가로</b>
                    </label>
                    <NumField k="ow" value={st.ow} onPut={(v) => putNum("ow", v)} />
                  </div>
                  <div className="row">
                    <label htmlFor="od">
                      <b>깊이</b>
                    </label>
                    <NumField k="od" value={st.od} onPut={(v) => putNum("od", v)} />
                  </div>
                </div>
                <div className="basket-add">
                  <button
                    type="button"
                    id="basket-add"
                    data-testid="basket-add"
                    onClick={addToBasket}
                    disabled={!rankedSelected || inBasket}
                    aria-describedby="basket-help"
                  >
                    {inBasket
                      ? "비교함에 담김 ✓"
                      : basketFull
                        ? `비교함이 가득 찼어요 (${BASKET_MAX}/${BASKET_MAX})`
                        : `이 제품 비교함에 담기 (${basket.length}/${BASKET_MAX})`}
                  </button>
                  <span id="basket-help" className="note">
                    최대 3개를 담으면 우리 집 문 폭 기준으로 한눈에 비교해 드려요. 담은 후보는 이 브라우저에 저장돼요.
                  </span>
                </div>
                {basketMsg ? (
                  <p className="basket-msg" role="alert" data-testid="basket-full-msg">
                    {basketMsg}
                  </p>
                ) : null}
              </>
            )}
            {hideItemPicker ? (
              <p className="picked-item" data-testid="picked-item">
                지금 보는 제품: <b>{it.n}</b> · 가로 {cm(it.w)} × 깊이 {cm(it.d)}
                {it.h ? ` × 높이 ${cm(it.h)}` : ""} (제조사 공식 규격)
              </p>
            ) : null}
          </section>
          <section>
            <h2>세 군데만 재세요</h2>
            <div className="row">
              <label htmlFor="door">
                <b>현관문</b>
                <small>활짝 열고 안쪽 폭</small>{" "}
                <span className={"gap" + (gaps.door < -1e-6 ? " bad" : "")} id="g-door">
                  {gaps.door < -1e-6 ? `${cm(Math.max(0.1, -gaps.door))} 모자람` : `${cm(gaps.door)} 남음`}
                </span>
              </label>
              <NumField k="door" value={st.door} onPut={(v) => putNum("door", v)} />
            </div>
            <div className="row">
              <label htmlFor="hall">
                <b>복도</b>
                <small>신발장 튀어나온 곳 기준</small>{" "}
                <span className={"gap" + (gaps.hall < -1e-6 ? " bad" : "")} id="g-hall">
                  {gaps.hall < -1e-6 ? `${cm(Math.max(0.1, -gaps.hall))} 모자람` : `${cm(gaps.hall)} 남음`}
                </span>
              </label>
              <NumField k="hall" value={st.hall} onPut={(v) => putNum("hall", v)} />
            </div>
            <div className="row" id="rrow" hidden={st.one}>
              <label htmlFor="room">
                <b>방문</b>
                <small>문짝 두께를 뺀 폭</small>{" "}
                <span className={"gap" + (gaps.room < -1e-6 ? " bad" : "")} id="g-room">
                  {gaps.room < -1e-6 ? `${cm(Math.max(0.1, -gaps.room))} 모자람` : `${cm(gaps.room)} 남음`}
                </span>
              </label>
              <NumField k="room" value={st.room} onPut={(v) => putNum("room", v)} />
            </div>
            <label className="chk" htmlFor="one">
              <input
                type="checkbox"
                id="one"
                checked={st.one}
                onChange={(e) => update({ one: e.target.checked })}
              />
              방문이 없는 원룸이에요
            </label>
            <div className="row">
              <label htmlFor="pad">
                <b>포장과 손 여유</b>
                <small>제품 폭에 더하는 값. 6cm는 가정이에요</small>
              </label>
              <NumField k="pad" value={st.pad} onPut={(v) => putNum("pad", v)} />
            </div>
            <div className="saved-row" data-testid="save-badge">
              <p className="saved-note">우리 집 문 치수 자동 저장됨 · 다시 열면 이 값 그대로예요</p>
              <button type="button" id="reset-saved" data-testid="reset-saved" onClick={onResetSaved}>
                저장 초기화
              </button>
            </div>
            {resetMsg ? (
              <p className="note" role="status" data-testid="reset-msg">
                {resetMsg}
              </p>
            ) : null}
          </section>
        </div>

        {!hideItemPicker ? (
          <section className="wrap basket" data-testid="basket-section" aria-label="후보 가전 비교함">
            <h2>후보 가전 비교함 (최대 3개)</h2>
            {basket.length === 0 ? (
              <p className="note" data-testid="basket-empty">
                비교함이 비어 있어요. 제품을 고르고 [이 제품 비교함에 담기]를 누르면 우리 집 문 폭 기준으로 최대 3개를 한눈에 비교해 드려요.
              </p>
            ) : (
              <div className="basket-list" id="basket-list">
                {basket.map((id) => {
                  const bi = items.find((x) => x.id === id);
                  if (!bi) return null;
                  const bs = { ...st, item: id };
                  const bj = judge(bs, items);
                  const bit = curItem(bs, items);
                  const bv = verdictOf(bs, bj, bit, items);
                  const bl = live.ok && live.source === "live" ? live.products[bi.slug] ?? null : null;
                  return (
                    <article className="basket-card" key={id} data-testid={`basket-row-${id}`}>
                      <h3>
                        {bi.n} <small>{bi.k}</small>
                      </h3>
                      <p className="basket-dims">
                        가로 {cm(bi.w)} × 깊이 {cm(bi.d)}
                        {bi.h ? ` × 높이 ${cm(bi.h)}` : ""}
                        {bi.rank ? ` · ${bi.cat} ${bi.rank}위` : ""}
                      </p>
                      <p className={"basket-verdict" + (bj.ok ? " ok" : " no")}>
                        <b>{bv.vt}</b> — {bv.vs}
                      </p>
                      <p className="note">
                        {bl
                          ? `이번 주 AI 답변 ${bl.mentions}편 중 이 제품 크기 언급 ${bl.sizeMentions}편`
                          : `4주 실측: AI 답변 ${bi.all}편 중 크기 언급 ${bi.cm}편`}
                      </p>
                      <div className="basket-actions">
                        <button
                          type="button"
                          data-testid={`basket-select-${id}`}
                          aria-pressed={st.item === id}
                          onClick={() => update({ item: id })}
                        >
                          {st.item === id ? "보는 중" : "이 제품으로 보기"}
                        </button>
                        <button type="button" data-testid={`basket-remove-${id}`} onClick={() => removeFromBasket(id)}>
                          빼기
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}

        <section className="card">
          <div className="wrap">
            <div>
              <h2>주문 전에 보낼 메모</h2>
              <ol id="memo">
                {memo.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ol>
            </div>
            <button id="copy" type="button" onClick={onCopy}>
              {copyLabel}
            </button>
            <textarea
              id="fallback"
              ref={fallbackRef}
              hidden={fallback === null}
              readOnly
              aria-label="복사할 메모"
              value={fallback ?? ""}
            />
            <div className="card-actions">
              <button type="button" id="ics-download" data-testid="ics-download" onClick={onIcs}>
                {icsLabel}
              </button>
              <Link className="card-link" href="/audit">
                AI 답변 원문 실측표 보기 →
              </Link>
            </div>
          </div>
        </section>

        {showData ? (
          <div className="wrap data">
            <section>
              <p className="big" data-testid="big-number">
                <span className="big-total">{data.meta.answersOk.toLocaleString("en-US")}편 중</span>{" "}
                <span className="big-num">{data.passage.headline}편</span>
              </p>
              <h2>AI는 통로 폭을 거의 말하지 않아요</h2>
              <p style={{ marginTop: 8 }}>
                AI 추천 답변 {data.meta.answersOk.toLocaleString("en-US")}편에서 통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입
                표현이 나온 답변 수입니다(중복 제거). &lsquo;통로 폭&rsquo;만 정확히 찾으면 {data.passage.strictTongro}편이에요. 문 열림을 말한
                답변도 {data.doorOpen}편뿐이었어요.
              </p>
              <p className="note" style={{ marginTop: 8 }}>
                통로 폭 {data.passage.widthTerms["통로 폭"]} · 복도 폭 {data.passage.widthTerms["복도 폭"]} · 현관 폭 {data.passage.widthTerms["현관 폭"]} · 문 폭{" "}
                {data.passage.widthTerms["문 폭"]} · 문 너비 {data.passage.widthTerms["문 너비"]} · 문틀 {data.passage.widthTerms["문틀"]} · 반입 {data.passage.banip}
              </p>
              <p className="note" style={{ marginTop: 8 }}>
                위 숫자는 2026-11-29~12-20 4주 · 185개 질문의 저장본 실측이고, 화면 맨 위의 실시간 카드는 지금 GenRank API v2 응답에서
                매번 다시 계산합니다.
              </p>
            </section>
            <section>
              <h2 id="aih">
                {it.ranked ? `${it.n}, 이 제품 크기를 말한 답변은 ${it.cm}편` : "추천 제품별로 크기를 말한 답변"}
              </h2>
              <p id="aip" style={{ margin: "8px 0 14px" }}>
                {it.ranked ? (
                  <>
                    이 제품이 나온 AI 답변 {it.all}편 가운데 이 제품 자체의 가로·세로·깊이(cm/mm)를 말한 답변만 원문 직접 판독으로
                    센 값이에요(4주 저장본).{" "}
                    <a href={it.entityUrl} target="_blank" rel="noopener noreferrer">
                      GenRank에서 원문 보기
                    </a>
                    {it.weekShort ? ` · 순위 측정 주 ${it.weekShort}` : ""}
                  </>
                ) : (
                  "제품 이름이 나온 답변 가운데 그 제품 자체의 크기를 말한 답변 수예요."
                )}
              </p>
              <div id="bars">
                {rankedItems.map((i) => (
                  <div className="bar" key={i.id}>
                    <Link href={doorProductPath(i.slug)}>{i.n}</Link>
                    <span>
                      <i style={{ width: `${i.all ? (i.cm / i.all) * 100 : 0}%` }} />
                    </span>
                    <b>
                      {i.all}편 중 {i.cm}편
                    </b>
                  </div>
                ))}
              </div>
              <p className="note" style={{ marginTop: 10 }}>
                GenRank 항목 원문:{" "}
                {rankedItems.map((i) => (
                  <a
                    key={i.id}
                    href={i.entityUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginRight: 10, fontWeight: 600 }}
                  >
                    {i.n} ↗
                  </a>
                ))}
              </p>
            </section>
          </div>
        ) : null}
      </main>

      {/* 기사님께 보낼 반입 확인 카드 미리보기 (Canvas → PNG) */}
      <canvas ref={canvasRef} id="share-canvas" width={1080} height={1350} hidden aria-hidden="true" />
      {cardOpen && cardUrl ? (
        <div
          className="card-modal"
          role="dialog"
          aria-modal="true"
          aria-label="기사님께 보낼 반입 확인 카드"
          data-testid="share-card-preview"
        >
          <div className="card-modal-in">
            <h2>기사님께 보낼 반입 확인 카드</h2>
            <p className="note">아래 카드를 PNG로 저장해 가족·기사님께 보내거나, 공유 링크를 함께 보내세요.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardUrl} alt={`${it.n} 반입 확인 카드`} width={1080} height={1350} />
            <div className="card-modal-actions">
              <a id="card-download" data-testid="card-download" href={cardUrl} download="door-check-card.png">
                PNG로 저장
              </a>
              <button type="button" id="card-link-copy" onClick={onCopyLink}>
                {linkLabel}
              </button>
              <button type="button" id="card-close" data-testid="card-close" onClick={() => setCardOpen(false)}>
                닫기
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
