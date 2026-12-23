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

function clampNum(k: NumKey, v: number): number {
  const [lo, hi] = LIM[k];
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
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
  /** 제품·카테고리·질문 페이지에서 미리 선택할 제품 id */
  initialItem?: string;
  heading?: { h1: string; lead: string };
  /** 제품 페이지처럼 제품 선택 UI를 숨기고 initialItem 으로 고정 */
  hideItemPicker?: boolean;
  /** 첫 화면 하단 데이터 섹션 표시 여부 */
  showData?: boolean;
}

export default function DoorCheck({
  items,
  data,
  initialItem,
  heading,
  hideItemPicker = false,
  showData = true,
}: DoorCheckProps) {
  const [st, setSt] = useState<DoorState>(() => ({
    ...DEFAULT_STATE,
    ...(initialItem ? { item: initialItem } : {}),
  }));
  const [tick, setTick] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [copyLabel, setCopyLabel] = useState("메모 복사");
  const [fallback, setFallback] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);

  // 첫 방문이 아니면 localStorage('door1')에 저장한 마지막 상태를 복원한다.
  // 제품·카테고리·질문 페이지처럼 initialItem 이 주어지면 제품 선택은 그 값으로 고정한다.
  // 마운트 1회에 한해 외부 저장소(localStorage)를 읽어 초기 상태를 맞추는 동기화다.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("door1") || "null");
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
          return next;
        });
      }
    } catch {
      /* 저장본 없음/손상 → 기본값 */
    }
    setHydrated(true);
    setTick((t) => t + 1);
  }, [items, initialItem]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("door1", JSON.stringify(st));
    } catch {
      /* 저장 불가 환경 무시 */
    }
  }, [st, hydrated]);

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

  const onCopy = async () => {
    const s = ["[가전 반입 확인]", ...memoOf(st, j, it)].join("\n");
    try {
      await navigator.clipboard.writeText(s);
      setFallback(null);
      setCopyLabel("복사했어요");
    } catch {
      setFallback(s);
      setCopyLabel("아래 글을 복사하세요");
    }
    window.setTimeout(() => setCopyLabel("메모 복사"), 2500);
  };

  const p = data.passage;
  const rankedItems = items.filter((i) => i.ranked);
  // 첫 화면에는 제품 버튼 4개만 보여 주고 나머지는 '더 보기'로 펼친다. 고른 제품은 항상 보이게 둔다.
  const visibleRanked = showAll ? rankedItems : rankedItems.filter((i, idx) => idx < 4 || i.id === st.item);
  const hiddenCount = rankedItems.length - visibleRanked.length;
  const canExpand = rankedItems.length > 4;
  const ownItemLite = items.find((i) => i.id === "own");
  // 제품마다 반복하던 측정 주 문구는 목록 위에 한 번만 쓴다.
  const weekLine = Array.from(new Set(rankedItems.map((i) => i.weekShort ?? i.weekIso ?? "").filter(Boolean))).join(" · ");

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="head">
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
              <p className="ai-line" data-testid="verdict-ai-stat">
                이 제품이 나온 AI 답변 <b>{it.all}편</b> 중 이 제품 자체 크기를 말한 답변 <b>{it.cm}편</b> ·{" "}
                <a href={it.entityUrl} target="_blank" rel="noopener noreferrer">
                  GenRank 원문 보기 ↗
                </a>
                {it.weekIso ? (
                  <span className="ai-week" data-testid="verdict-ai-week">
                    {" "}
                    · 측정 주 {it.weekIso} ({it.source === "live" ? "실시간" : "저장본"})
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
        </div>
      </header>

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
                  {canExpand ? (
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
                  {ownItemLite ? (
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
          </section>
        </div>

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
          </div>
        </section>

        {showData ? (
          <div className="wrap data">
            <section>
              <p className="big" data-testid="big-number">
                <span className="big-total">{data.meta.answersOk.toLocaleString("en-US")}편 중</span>{" "}
                <span className="big-num">{p.headline}편</span>
              </p>
              <h2>AI는 통로 폭을 거의 말하지 않아요</h2>
              <p style={{ marginTop: 8 }}>
                AI 추천 답변 {data.meta.answersOk.toLocaleString("en-US")}편에서 통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입
                표현이 나온 답변 수입니다(중복 제거). &lsquo;통로 폭&rsquo;만 정확히 찾으면 {p.strictTongro}편이에요. 문 열림을 말한
                답변도 {data.doorOpen}편뿐이었어요.
              </p>
              <p className="note" style={{ marginTop: 8 }}>
                통로 폭 {p.widthTerms["통로 폭"]} · 복도 폭 {p.widthTerms["복도 폭"]} · 현관 폭 {p.widthTerms["현관 폭"]} · 문 폭{" "}
                {p.widthTerms["문 폭"]} · 문 너비 {p.widthTerms["문 너비"]} · 문틀 {p.widthTerms["문틀"]} · 반입 {p.banip}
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
                    센 값이에요.{" "}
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
    </>
  );
}
