"use client";

import { useEffect, useState } from "react";

/**
 * 첫 화면 최상단 「내 기록 상태 바」 (v9).
 * - 이번 주 새 문제 수 · 연속 정답/최고 기록(localStorage) · 저장한 진단 N건 · 지난주 대비 변동을 항상 보여 준다.
 * - 0건일 때도 "첫 도전 시작 →"으로 깔끔하게 표시한다.
 * - 지난 방문 이후 새 측정 주차(week_start)가 관측되면 눈에 띄는 배지로 알리고,
 *   이전 주차에 저장한 진단이 있으면 바로 "다시 채점" 버튼을 띄운다.
 */

const STREAK_KEY = "geopatch:quiz:v1";
const SEEN_WEEK_KEY = "geopatch:seen-week:v1";
const STREAK_EVENT = "geopatch:streak";

interface StreakState {
  answered: number;
  correct: number;
  streak: number;
  best: number;
}

const EMPTY: StreakState = { answered: 0, correct: 0, streak: 0, best: 0 };

function readStreak(): StreakState {
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    return {
      answered: Number(parsed.answered) || 0,
      correct: Number(parsed.correct) || 0,
      streak: Number(parsed.streak) || 0,
      best: Number(parsed.best) || 0,
    };
  } catch {
    return EMPTY;
  }
}

export interface RevisitBarProps {
  /** 이번 측정 주차 라벨 (예: 2026-52주) */
  weekLabel: string;
  /** 관측된 최신 주차 week_start (예: 2026-12-20) — 새 주차 감지 비교용 */
  weekStart: string | null;
  /** 이번 주 퀴즈 카드 수 */
  quizTotal: number;
  /** 이 브라우저에 저장된 진단 수 (localStorage) */
  historyCount: number;
  historyReady: boolean;
  /** 지난주 대비 (서버 계산: 전주 순위 비교) */
  weekly: { previousLabel: string | null; risers: number; fallers: number; scope: number } | null;
  /** 이전 주차에 진단한 항목이 있을 때 — 새 주차로 바로 다시 채점 */
  newerWeek: { brand: string; fromWeekLabel: string; weekLabel: string } | null;
  onRecheckNewer: () => void;
}

export default function RevisitBar({
  weekLabel,
  weekStart,
  quizTotal,
  historyCount,
  historyReady,
  weekly,
  newerWeek,
  onRecheckNewer,
}: RevisitBarProps) {
  const [streak, setStreak] = useState<StreakState>(EMPTY);
  const [seenSince, setSeenSince] = useState<{ weekStart: string; label: string } | null>(null);

  useEffect(() => {
    const sync = () => setStreak(readStreak());
    const timer = window.setTimeout(() => {
      sync();
      // 지난 방문 때 본 측정 주차와 지금 주차를 비교해 "새 측정 주차" 배지를 띄운다.
      if (weekStart) {
        try {
          const raw = window.localStorage.getItem(SEEN_WEEK_KEY);
          if (raw) {
            const prev = JSON.parse(raw) as { weekStart?: string; label?: string };
            if (prev?.weekStart && prev.weekStart < weekStart) {
              setSeenSince({ weekStart: prev.weekStart, label: prev.label ?? prev.weekStart });
            }
          }
          window.localStorage.setItem(SEEN_WEEK_KEY, JSON.stringify({ weekStart, label: weekLabel }));
        } catch {
          // 저장 공간이 막혀도 배지 없이 상태 바는 계속 동작한다.
        }
      }
    }, 0);
    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<StreakState>).detail;
      if (detail && typeof detail.answered === "number") setStreak(detail);
      else sync();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STREAK_KEY) sync();
    };
    window.addEventListener(STREAK_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(STREAK_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, [weekStart, weekLabel]);

  const showNewWeek = Boolean(newerWeek || seenSince);

  return (
    <section id="revisit-bar" data-revisit-bar aria-label="내 기록 상태 바 — 이번 주 문제·연속 정답·저장한 진단·지난주 대비" className="border border-stone-900 bg-[#fbf9f3]">
      <div className="grid grid-cols-[1.12fr_1.04fr_1.04fr_0.8fr] divide-x divide-stone-300">
        <div className="min-w-0 px-1.5 py-1.5 sm:px-3.5 sm:py-2">
          <p className="whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-normal text-orange-700 sm:text-[9.5px] sm:tracking-[0.06em]">이번 주 {weekLabel}</p>
          <p data-revisit-quiz className="mt-0.5 whitespace-nowrap text-[11px] font-black leading-tight text-stone-950 sm:text-[13px]">새 문제 {quizTotal}개</p>
        </div>
        <div className="min-w-0 px-1.5 py-1.5 sm:px-3.5 sm:py-2">
          <p className="whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-normal text-stone-500 sm:text-[9.5px] sm:tracking-[0.06em]">연속 정답 · 최고</p>
          {streak.answered > 0 ? (
            <p data-revisit-streak className="mt-0.5 whitespace-nowrap text-[11px] font-black leading-tight text-stone-950 sm:text-[13px]">
              {streak.streak}회 · 최고 {streak.best}회
            </p>
          ) : (
            <a href="#blind-quiz" data-revisit-start className="mt-0.5 inline-block whitespace-nowrap text-[11px] font-black leading-tight text-orange-800 underline decoration-orange-400 underline-offset-2">
              첫 도전 시작 →
            </a>
          )}
        </div>
        <div className="min-w-0 px-1.5 py-1.5 sm:px-3.5 sm:py-2">
          <p className="whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-normal text-stone-500 sm:text-[9.5px] sm:tracking-[0.06em]">저장한 진단</p>
          {!historyReady ? (
            <p className="mt-0.5 text-[11px] font-black leading-tight text-stone-400">…</p>
          ) : historyCount > 0 ? (
            <p data-revisit-history className="mt-0.5 whitespace-nowrap text-[11px] font-black leading-tight text-stone-950 sm:text-[13px]">{historyCount}건</p>
          ) : (
            <a href="#editor-drawer" data-revisit-history className="mt-0.5 inline-block whitespace-nowrap text-[11px] font-black leading-tight text-stone-700 underline decoration-stone-400 underline-offset-2">
              0건 · 채점 →
            </a>
          )}
        </div>
        <div className="min-w-0 px-1.5 py-1.5 sm:px-3.5 sm:py-2" title={weekly ? `전주(${weekly.previousLabel ?? "–"}) 대비 Top ${weekly.scope}: 상승 ${weekly.risers} · 하락 ${weekly.fallers}` : undefined}>
          <p className="whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-normal text-stone-500 sm:text-[9.5px] sm:tracking-[0.06em]">지난주 대비</p>
          <p data-revisit-weekly className="mt-0.5 whitespace-nowrap text-[11px] font-black leading-tight text-stone-950 sm:text-[13px]">
            {weekly ? `▲${weekly.risers} ▼${weekly.fallers}` : "–"}
          </p>
        </div>
      </div>

      {showNewWeek && (
        <div role="status" data-revisit-newweek className="flex flex-wrap items-center justify-between gap-2 border-t border-orange-700 bg-orange-50 px-3 py-2">
          <p className="break-keep text-[11.5px] font-bold leading-snug text-orange-950">
            {newerWeek ? (
              <>
                새 측정 주차 알림 — <b>{newerWeek.fromWeekLabel}</b>에 진단한 <b>{newerWeek.brand}</b>를 새 주차({newerWeek.weekLabel})로 다시 채점해 순위·질문·인용 변화를 확인하세요.
              </>
            ) : seenSince ? (
              <>
                새 측정 주차 <b>{weekLabel}</b> 등장 — 지난 방문 때({seenSince.label})와 다른 새 데이터로 문제·역설이 바뀌었습니다.
              </>
            ) : null}
          </p>
          {newerWeek && (
            <button
              type="button"
              id="revisit-recheck"
              onClick={onRecheckNewer}
              className="inline-flex min-h-11 shrink-0 items-center rounded bg-orange-700 px-3.5 text-xs font-extrabold text-white transition hover:bg-orange-800"
            >
              {newerWeek.brand} 다시 채점
            </button>
          )}
        </div>
      )}
    </section>
  );
}
