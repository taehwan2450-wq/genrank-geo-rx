"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gapTextKo, formatViewsKo, readWatch, watchKeyOf, writeWatch, WATCH_EVENT, type WatchItem } from "@/lib/watch";

/**
 * 첫 화면 최상단 1줄 에디토리얼 상태 바 (v10.1).
 * "2026-52주 · 매주 일요일 AI 갱신 · 위키 30일(11.21~12.20) · 추적 저장 N건 · 다음 측정 D-6"
 * - 추적 저장 N건: localStorage 추적함(bubble-watch-v1)을 읽어 표시. 누르면 저장 목록이 열린다.
 * - 새 주차 감지: 저장 항목의 weekStart가 지금 측정 주차와 다르면 주황 배지 + 저장 항목 바로 보기.
 */
export function RevisitBar({
  weekIso,
  weekStart,
  wikiShort,
  nextBasisDate,
  dDay,
}: {
  weekIso: string;
  weekStart: string;
  wikiShort: string;
  nextBasisDate: string;
  dDay: string;
}) {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setItems(readWatch());
    };
    sync();
    window.addEventListener(WATCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WATCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const newWeek = items.some((it) => it.weekStart !== weekStart);
  const basisShort = nextBasisDate ? nextBasisDate.slice(5).replace("-", ".") : "";

  function removeItem(it: WatchItem) {
    writeWatch(readWatch().filter((x) => watchKeyOf(x) !== watchKeyOf(it)));
  }

  return (
    <div className="border-b border-stone-900/20 bg-[#fbf9f3]" data-testid="revisit-bar">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-1.5 font-mono text-[10px] leading-none text-stone-600 sm:flex-nowrap sm:px-6">
        <span className="shrink-0 font-black text-stone-900">{weekIso}</span>
        <span aria-hidden="true" className="hidden shrink-0 text-stone-300 sm:inline">·</span>
        <span className="shrink-0 whitespace-nowrap">매주 일요일 AI 갱신</span>
        <span aria-hidden="true" className="hidden shrink-0 text-stone-300 sm:inline">·</span>
        <span className="shrink-0 whitespace-nowrap">위키 30일({wikiShort})</span>
        <span aria-hidden="true" className="hidden shrink-0 text-stone-300 sm:inline">·</span>
        <button
          type="button"
          data-testid="watch-count"
          onClick={() => {
            if (items.length > 0) setOpen((o) => !o);
          }}
          aria-expanded={items.length > 0 ? open : undefined}
          className={`shrink-0 whitespace-nowrap underline decoration-stone-900/30 underline-offset-2 ${
            items.length > 0 ? "font-bold text-stone-900 hover:decoration-stone-900" : "cursor-default"
          }`}
        >
          추적 저장 <strong data-testid="watch-count-num">{items.length}</strong>건
        </button>
        <span aria-hidden="true" className="hidden shrink-0 text-stone-300 sm:inline">·</span>
        <span className="shrink-0 whitespace-nowrap">
          다음 측정 <strong className="font-black text-stone-900" data-testid="dday">{dDay}</strong>
          {basisShort ? `(${basisShort})` : ""}
        </span>
        {newWeek && (
          <button
            type="button"
            data-testid="new-week-badge"
            onClick={() => setOpen(true)}
            className="shrink-0 bg-[#c2410c] px-1.5 py-0.5 font-black text-white hover:bg-[#9a3412]"
          >
            새 주차 · 저장 항목 보기
          </button>
        )}
      </div>

      {open && items.length > 0 && (
        <div className="border-t border-stone-900/10" data-testid="watch-panel">
          <ul className="mx-auto max-w-6xl divide-y divide-stone-900/10 px-4 sm:px-6">
            {items.map((it) => {
              const stale = it.weekStart !== weekStart;
              return (
                <li key={watchKeyOf(it)} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5">
                  <Link
                    href={it.sharePath}
                    className="text-[12px] font-bold text-stone-900 underline decoration-stone-900/30 underline-offset-2 hover:decoration-stone-900"
                  >
                    {it.name}
                  </Link>
                  <span className="font-mono text-[10px] text-stone-600">
                    {it.categoryName} · AI {it.aiRank}위 vs 대중 {it.publicRank ?? "–"}위 · {gapTextKo(it.gap)} · 위키 30일{" "}
                    {formatViewsKo(it.totalViews)}
                  </span>
                  <span className={`font-mono text-[9px] font-bold ${stale ? "bg-[#f6dcd8] px-1 text-[#b3261e]" : "text-stone-500"}`}>
                    {stale ? `${it.weekIso} 저장 → ${weekIso} 재측정 필요` : `${weekIso} 저장`}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(it)}
                    className="ml-auto min-h-[26px] font-mono text-[10px] text-stone-500 underline underline-offset-2 hover:text-stone-900"
                  >
                    삭제
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
