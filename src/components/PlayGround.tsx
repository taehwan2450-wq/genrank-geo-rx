"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Anomaly } from "@/lib/anomalies";
import { genrankCategoryUrl, genrankDisplayUrl, mapSearchLinks } from "@/lib/links";
import type { PlayCategory, PlayData } from "@/lib/play";
import type { QuizCard } from "@/lib/quiz";
import { ArrowUpRightIcon, CheckIcon, LoaderIcon } from "./Icons";
import ShareResultCard from "./ShareResultCard";
import { cn } from "./ui";

const STREAK_KEY = "geopatch:quiz:v1";
/** 첫 화면 상태 바(RevisitBar)가 연속 정답을 즉시 다시 읽도록 알리는 창 이벤트 */
const STREAK_EVENT = "geopatch:streak";

interface StreakState {
  answered: number;
  correct: number;
  streak: number;
  best: number;
}

function readStreak(): StreakState {
  if (typeof window === "undefined") return { answered: 0, correct: 0, streak: 0, best: 0 };
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    if (!raw) return { answered: 0, correct: 0, streak: 0, best: 0 };
    const parsed = JSON.parse(raw) as Partial<StreakState>;
    return {
      answered: Number(parsed.answered) || 0,
      correct: Number(parsed.correct) || 0,
      streak: Number(parsed.streak) || 0,
      best: Number(parsed.best) || 0,
    };
  } catch {
    return { answered: 0, correct: 0, streak: 0, best: 0 };
  }
}

function writeStreak(value: StreakState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STREAK_KEY, JSON.stringify(value));
  } catch {
    // 저장 공간이 꽉 찼거나 시크릿 모드여도 퀴즈 자체는 계속 동작한다.
  }
  window.dispatchEvent(new CustomEvent<StreakState>(STREAK_EVENT, { detail: value }));
}

/** 다음 측정 주차 재검사 일정(.ics) — 실제 계산된 다음 주 월요일 09:00–09:30 KST, 30분 전 알림 */
function buildNextWeekIcs(data: PlayData): string | null {
  const nw = data.nextWeek;
  if (!nw) return null;
  const ymd = nw.basisDate.replace(/-/g, "");
  const stamp = `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const catUrl = genrankCategoryUrl(data.categoryKey);
  const description = `GenRank ${nw.isoLabel} 측정 주차(${nw.basisDate} 기준)에 ${data.categoryName} 업종의 실측 역설을 다시 확인합니다. 업종 페이지: ${catUrl}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GEO Patch Studio//GenRank Recheck//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:geopatch-recheck-${data.categoryKey}-${nw.weekStart}@genrank-geo-rx.vercel.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Seoul:${ymd}T090000`,
    `DTEND;TZID=Asia/Seoul:${ymd}T093000`,
    `SUMMARY:GenRank ${nw.isoLabel} 측정 주차 확인 — ${data.categoryName} 실측 역설 재측정`,
    `DESCRIPTION:${description}`,
    `URL:${catUrl}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:GenRank 재측정 30분 전",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

const OPTION_LABEL = ["A", "B", "C", "D"];

export default function PlayGround({
  initial,
  categories,
  onChallenge,
}: {
  initial: PlayData;
  categories: PlayCategory[];
  onChallenge: (card: QuizCard) => void;
}) {
  const [data, setData] = useState<PlayData>(initial);
  const [loadingCategory, setLoadingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState<StreakState>({ answered: 0, correct: 0, streak: 0, best: 0 });
  const [streakReady, setStreakReady] = useState(false);
  const [icsDone, setIcsDone] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const quizRef = useRef<HTMLDivElement>(null);
  const hydratedFullRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStreak(readStreak());
      setStreakReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // 첫 SSR에는 HTML 예산 때문에 퀴즈 카드를 일부만 싣고, 하이드레이션 직후 같은 업종의 전체 카드(8개)로 채운다.
  useEffect(() => {
    if (hydratedFullRef.current) return;
    hydratedFullRef.current = true;
    if (initial.quiz.length >= (initial.totalQuizCards ?? initial.quiz.length)) return;
    const controller = new AbortController();
    fetch(`/api/genrank/play?category=${encodeURIComponent(initial.categoryKey)}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => (response.ok ? ((await response.json()) as PlayData & { ok?: boolean }) : null))
      .then((payload) => {
        if (payload && payload.ok !== false && payload.categoryKey === initial.categoryKey && Array.isArray(payload.quiz) && payload.quiz.length > 1) {
          setData((prev) => (prev.categoryKey === initial.categoryKey ? { ...payload, totalQuizCards: payload.quiz.length } : prev));
        }
      })
      .catch(() => {
        // 전체 카드를 못 채워도 첫 카드로 퀴즈는 계속 동작한다.
      });
    return () => controller.abort();
  }, [initial]);

  const cards = data.quiz;
  const totalCards = data.totalQuizCards ?? cards.length;
  const safeIndex = cards.length > 0 ? cardIndex % cards.length : 0;
  const card: QuizCard | null = cards[safeIndex] ?? null;
  const selectedOption = card ? answers[card.id] : undefined;
  const answered = typeof selectedOption === "number";

  // 이번 세션(현재 업종)에서 푼 문제의 정답 수 — 결과 카드(공유 카드)에 쓴다.
  const sessionStats = cards.reduce(
    (acc, item) => {
      const picked = answers[item.id];
      if (typeof picked === "number") {
        acc.answered += 1;
        if (picked === item.correctIndex) acc.correct += 1;
      }
      return acc;
    },
    { answered: 0, correct: 0 },
  );

  const switchCategory = useCallback(
    async (key: string) => {
      if (key === data.categoryKey && !categoryError) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoadingCategory(true);
      setCategoryError(null);
      try {
        const response = await fetch(`/api/genrank/play?category=${encodeURIComponent(key)}`, { signal: controller.signal, cache: "no-store" });
        const payload = (await response.json().catch(() => null)) as (PlayData & { ok?: boolean; error?: string }) | null;
        if (!response.ok || !payload || payload.ok === false) {
          throw new Error(payload?.error || `업종 데이터를 불러오지 못했습니다 (HTTP ${response.status}).`);
        }
        setData(payload);
        setCardIndex(0);
        setAnswers({});
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setCategoryError(error instanceof Error ? error.message : "업종 데이터를 불러오지 못했습니다.");
      } finally {
        if (abortRef.current === controller) {
          setLoadingCategory(false);
          abortRef.current = null;
        }
      }
    },
    [data.categoryKey, categoryError],
  );

  const answer = (optionIndex: number) => {
    if (!card || answered) return;
    setAnswers((prev) => ({ ...prev, [card.id]: optionIndex }));
    if (streakReady && !(card.id in answers)) {
      const isCorrect = optionIndex === card.correctIndex;
      setStreak((prev) => {
        const next: StreakState = {
          answered: prev.answered + 1,
          correct: prev.correct + (isCorrect ? 1 : 0),
          streak: isCorrect ? prev.streak + 1 : 0,
          best: isCorrect ? Math.max(prev.best, prev.streak + 1) : prev.best,
        };
        writeStreak(next);
        return next;
      });
    }
  };

  const nextCard = () => {
    if (cards.length === 0) return;
    setCardIndex((prev) => (prev + 1) % cards.length);
    quizRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const downloadNextWeekIcs = () => {
    const ics = buildNextWeekIcs(data);
    if (!ics) return;
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `GenRank-다음측정-${data.nextWeek?.isoLabel ?? "next"}-${data.categoryName.replace(/[^\w가-힣]+/g, "-")}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(href);
    setIcsDone(true);
    window.setTimeout(() => setIcsDone(false), 2600);
  };

  const correctOption = card ? card.options[card.correctIndex] : null;
  const isCorrect = card && answered ? selectedOption === card.correctIndex : false;
  const cardIndexInQuestion = card ? Math.max(0, cards.filter((item) => item.questionSlug === card.questionSlug).findIndex((item) => item.id === card.id)) : 0;
  const cardLeadMapLinks = card && card.leadEntity ? mapSearchLinks(card.leadEntity) : [];

  return (
    <>
      {/* ── 업종 전환 탭 (모바일: 한 줄 가로 스크롤 · 터치 44px · sm 이상: 줄바꿈) ── */}
      <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" role="tablist" aria-label="역설 탐지기·퀴즈 업종 전환">
        <span className="mr-1 hidden shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500 sm:inline">업종 전환</span>
        {categories.map((category) => {
          const active = category.key === data.categoryKey;
          return (
            <button
              key={category.key}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={loadingCategory}
              data-category-tab={category.key}
              onClick={() => switchCategory(category.key)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-[12px] font-extrabold transition disabled:opacity-60 sm:min-h-9 sm:text-[11px]",
                active ? "border-stone-900 bg-stone-900 text-stone-50" : "border-stone-400 bg-white text-stone-700 hover:border-orange-700 hover:text-orange-800",
              )}
            >
              {category.label}
            </button>
          );
        })}
      </div>
      <div className="mt-0.5 hidden items-center justify-end gap-1 font-mono text-[10.5px] font-semibold text-stone-500 sm:flex">
        {loadingCategory ? (
          <>
            <LoaderIcon className="h-3 w-3 animate-spin" /> 불러오는 중…
          </>
        ) : (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-orange-700" />
            {data.categoryName} · {data.weekLabel} 실측{data.source === "snapshot" ? " 스냅샷" : " 실시간 API"}
          </>
        )}
      </div>
      {categoryError && (
        <p id="play-error" role="alert" className="mt-2 border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {categoryError}{" "}
          <button type="button" onClick={() => switchCategory(data.categoryKey)} className="min-h-9 underline underline-offset-2">
            다시 불러오기
          </button>
        </p>
      )}

      {/* ── ① 일일 AI 인용 블라인드 문장 게임 ── */}
      <section id="blind-quiz" ref={quizRef} aria-labelledby="blind-quiz-title" className="mt-3 scroll-mt-16">
        {card ? (
          <div className="border border-stone-900 bg-[#fbf9f3]">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-stone-900 bg-stone-900 px-3.5 py-2 text-stone-50 sm:px-4 sm:py-2.5">
              <p id="blind-quiz-title" className="flex flex-wrap items-center gap-x-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-orange-300 sm:text-[11px] sm:tracking-[0.14em]">
                오늘의 AI 인용 블라인드 문장 게임
                <span className="text-stone-400">· {card.weekLabel} 실측 GenRank 답변</span>
              </p>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold">
                <span data-quiz-progress className="border border-stone-600 px-2 py-1 text-stone-100">
                  문제 {safeIndex + 1}/{totalCards}
                </span>
                <span id="quiz-streak" className="border border-stone-600 px-2 py-1 text-stone-300">
                  연속 {streak.streak} · 정답 {streak.correct}/{streak.answered}
                </span>
              </div>
            </div>

            <div className="px-3.5 pb-4 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-700 sm:text-[10.5px]">Q{safeIndex + 1} · 실제 AI 질문</p>
              <h2 data-quiz-question className="display-serif mt-0.5 break-keep text-[21px] font-black leading-[1.25] tracking-tight text-stone-950 sm:mt-1 sm:text-[25px]">
                “{card.questionText}”
              </h2>
              <p className="mt-1.5 break-keep text-[12.5px] font-semibold leading-snug text-stone-600 sm:text-[13px]">
                {card.weekLabel} GenRank가 수집한 AI 답변 중, 이 질문에 <b className="text-stone-900">실제로 답하며 출처를 단 문장</b>은 어느 것일까요?
                <span className="hidden sm:inline"> (오답 1개는 미인용 홍보 문장)</span>
              </p>

              <ul className="mt-2.5 grid gap-2 sm:mt-3" data-quiz-options>
                {card.options.map((option, index) => {
                  const isAnswer = index === card.correctIndex;
                  const isPicked = index === selectedOption;
                  return (
                    <li key={`${card.id}-${index}`}>
                      <button
                        type="button"
                        data-quiz-option={index}
                        disabled={answered}
                        onClick={() => answer(index)}
                        className={cn(
                          "flex min-h-[52px] w-full items-start gap-3 border px-3 py-2.5 text-left transition active:translate-y-px sm:px-3.5 sm:py-3",
                          !answered && "border-stone-400 bg-white text-stone-900 hover:border-orange-700 hover:bg-orange-50/60",
                          answered && isAnswer && "border-emerald-700 bg-emerald-50 text-emerald-950",
                          answered && isPicked && !isAnswer && "border-rose-700 bg-rose-50 text-rose-950",
                          answered && !isPicked && !isAnswer && "border-stone-300 bg-white text-stone-500",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border font-mono text-[11px] font-black",
                            !answered && "border-stone-500 text-stone-700",
                            answered && isAnswer && "border-emerald-700 bg-emerald-700 text-white",
                            answered && isPicked && !isAnswer && "border-rose-700 bg-rose-700 text-white",
                            answered && !isPicked && !isAnswer && "border-stone-300 text-stone-400",
                          )}
                        >
                          {answered && isAnswer ? <CheckIcon className="h-3.5 w-3.5" /> : answered && isPicked && !isAnswer ? "×" : OPTION_LABEL[index]}
                        </span>
                        <span className="min-w-0 break-keep text-[14px] font-semibold leading-relaxed sm:text-[14.5px]">{option.text}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {answered && correctOption && (
                <div id="quiz-reveal" aria-live="polite" className="mt-3 border-t-2 border-stone-900 pt-3">
                  <p
                    className={cn(
                      "display-serif break-keep text-[19px] font-black leading-snug sm:text-xl",
                      isCorrect ? "text-emerald-800" : "text-rose-800",
                    )}
                  >
                    {isCorrect ? "정답입니다." : "아쉽지만 오답입니다."}{" "}
                    <span className="text-stone-900">
                      정답 문장은 {card.channelShort}({card.channelName})의 실제 답변에 있고, 인용한 출처 도메인은 {card.domain}
                      {card.domainTypeLabel ? ` (${card.domainTypeLabel})` : ""}입니다.
                    </span>
                  </p>

                  <dl className="mt-2.5 grid gap-2 border-y border-stone-300 py-2.5 text-[11.5px] sm:grid-cols-3 sm:text-xs">
                    <div>
                      <dt className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">인용한 AI 채널</dt>
                      <dd className="mt-0.5 font-extrabold text-stone-900">{card.channelName}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">출처 도메인</dt>
                      <dd className="mt-0.5 break-all font-mono text-[12px] font-extrabold text-orange-800">
                        {card.domain} <span className="font-sans font-semibold text-stone-500">· {card.domainTypeLabel}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">측정 주차</dt>
                      <dd className="mt-0.5 font-extrabold text-stone-900">
                        {card.weekLabel} {card.weekHref && (
                          <a
                            href={card.weekHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-1 inline-block break-all font-mono text-[10.5px] font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2"
                          >
                            {genrankDisplayUrl(card.weekHref)} ↗
                          </a>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-2.5 border-l-2 border-orange-700 bg-white px-3 py-2.5">
                    <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">
                      근거 원문 발췌 · {card.channelName} 실제 답변
                    </p>
                    <p className="mt-1 break-keep text-[13px] leading-relaxed text-stone-800">“{card.excerpt}”</p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                      <a
                        href={card.questionHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                      >
                        GenRank 질문 페이지 원문 <span className="break-all font-mono font-medium text-stone-500">{genrankDisplayUrl(card.questionHref)}</span>{" "}
                        <ArrowUpRightIcon className="h-2.5 w-2.5" />
                      </a>
                      {card.citationUrl && (
                        <a
                          href={card.citationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-semibold text-stone-700 underline decoration-stone-300 underline-offset-2 hover:text-orange-800"
                        >
                          AI가 실제로 인용한 페이지{card.citationTitle ? ` “${card.citationTitle.slice(0, 40)}”` : ""} <ArrowUpRightIcon className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </p>
                  </div>

                  {/* 실용 액션 — 정답 답변이 언급한 실제 장소·브랜드를 지도에서 검색 (좌표 하드코딩 없음) */}
                  {card.leadEntity && cardLeadMapLinks.length > 0 && (
                    <div data-reveal-map className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-dashed border-stone-300 pt-2 text-[11px]">
                      <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">답변이 언급한 곳 지도에서 보기</span>
                      <span className="font-bold text-stone-900">“{card.leadEntity}”</span>
                      {cardLeadMapLinks.map((map) => (
                        <a
                          key={map.host}
                          href={map.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                        >
                          {map.label} <span className="font-mono text-[9.5px] font-medium text-stone-500">{map.host}</span>
                          <ArrowUpRightIcon className="h-2.5 w-2.5" />
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="mt-1.5 space-y-0.5">
                    {card.options.map((option, index) =>
                      option.kind !== "answer" ? (
                        <p key={`note-${index}`} className="break-keep text-[11px] leading-relaxed text-stone-500">
                          <span className="mr-1 font-mono font-bold text-stone-600">{OPTION_LABEL[index]} 오답</span>
                          {option.note}
                        </p>
                      ) : null,
                    )}
                  </div>

                  {/* v9: 내 결과 카드 + 친구에게 도전장 보내기 (고정 주소 /play/… + 동적 OG PNG) */}
                  <ShareResultCard
                    categoryKey={card.categoryKey}
                    categoryName={card.categoryName}
                    questionSlug={card.questionSlug}
                    questionText={card.questionText}
                    weekLabel={card.weekLabel}
                    cardIndexInQuestion={cardIndexInQuestion}
                    correct={sessionStats.correct}
                    answered={sessionStats.answered}
                  />
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-300 pt-3">
                <button
                  id="next-question"
                  type="button"
                  onClick={nextCard}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded bg-stone-900 px-4 text-[13px] font-extrabold text-stone-50 transition hover:bg-orange-800"
                >
                  {safeIndex + 1 < totalCards ? "다음 문제 풀기 →" : "첫 문제부터 다시 →"}
                </button>
                <button
                  id="challenge-btn"
                  type="button"
                  onClick={() => onChallenge(card)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded border border-orange-700 bg-white px-4 text-[13px] font-extrabold text-orange-800 transition hover:bg-orange-50"
                >
                  이 질문의 내 1문장 패치 도전 <ArrowUpRightIcon className="h-3 w-3" />
                </button>
                <span className="ml-auto hidden font-mono text-[10px] font-semibold text-stone-500 sm:inline">
                  {streak.best > 0 ? `최고 연속 ${streak.best} · ` : ""}정답률 {streak.answered > 0 ? Math.round((streak.correct / streak.answered) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-stone-300 bg-[#fbf9f3] px-4 py-5 text-sm font-semibold text-stone-700">
            {data.note ?? "이 업종에는 아직 불러올 퀴즈 카드가 없습니다. 다른 업종 탭을 눌러 보세요."}
          </div>
        )}
      </section>

      {/* ── ② 2026-52주 실측 역설 탐지기 ── */}
      <section id="anomaly-finder" aria-labelledby="anomaly-title" className="mt-10 scroll-mt-16 sm:mt-12">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700 sm:tracking-[0.16em]">
              2026-52주 실측 역설 탐지기 · Live Anomaly Finder
            </p>
            <h2 id="anomaly-title" className="display-serif mt-1 break-keep text-[1.55rem] font-black leading-tight tracking-tight text-stone-950 sm:text-3xl">
              “{data.categoryName}” 데이터 4종을 맞대야 보이는 <span className="text-orange-700">실측 역설 {data.anomalies.length}가지</span>
            </h2>
          </div>
          <p className="max-w-md break-keep text-[11.5px] font-semibold leading-relaxed text-stone-600 sm:text-[11px]">
            GenRank API v2의 <b className="text-stone-900">순위·4주 매트릭스·엔티티 개요·질문별 실제 답변·인용 출처</b>를 교차 계산했습니다.
            모든 수치에 분자/분모 · 측정 주차({data.weekLabel}) · GenRank.com 원문 링크를 붙였습니다.
          </p>
        </div>

        {/* v9 캘린더 연동 — 다음 측정 주차에 이 업종 역설을 다시 확인하는 .ics 일정 */}
        {data.nextWeek && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border border-stone-900 bg-[#fbf9f3] px-3 py-2">
            <p className="break-keep text-[11.5px] font-semibold leading-snug text-stone-800">
              <span className="mr-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-orange-700">캘린더 연동</span>
              다음 측정 주차 <b className="text-stone-950">{data.nextWeek.isoLabel} ({data.nextWeek.basisDate} 기준)</b>에 이 업종의 실측 역설을 다시 확인하세요.
            </p>
            <button
              id="anomaly-ics"
              type="button"
              onClick={downloadNextWeekIcs}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded border border-stone-900 bg-white px-3.5 text-[12px] font-extrabold text-stone-900 transition hover:bg-stone-100"
            >
              {icsDone ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <span aria-hidden className="font-mono text-[10px] font-black">ICS</span>}
              {icsDone ? "재측정 일정 저장됨" : "재측정 일정 .ics 저장"}
            </button>
          </div>
        )}

        {data.anomalies.length > 0 ? (
          <ol className="mt-3 border-x border-b border-stone-900">
            {data.anomalies.map((anomaly: Anomaly) => {
              const placeMapLinks = anomaly.place ? mapSearchLinks(anomaly.place) : [];
              return (
                <li key={anomaly.id} data-anomaly={anomaly.id} className="anomaly-card border-t border-stone-900 bg-[#fbf9f3] px-3.5 py-4 sm:px-4">
                  <div className="grid gap-2 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-4">
                    <div>
                      <p className="display-serif text-xl font-black leading-none text-orange-700">{anomaly.no}</p>
                      <p className="mt-1.5 font-mono text-[9.5px] font-bold uppercase leading-snug tracking-[0.1em] text-stone-600">{anomaly.kicker}</p>
                      <span className="mt-1.5 inline-block border border-stone-400 bg-white px-1.5 py-0.5 font-mono text-[9px] font-bold text-stone-600">
                        측정 주차 {anomaly.weekLabel}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="display-serif break-keep text-[17px] font-black leading-snug text-stone-950 sm:text-[18px]">{anomaly.title}</h3>
                      <p className="mt-1.5 break-keep text-[12.5px] leading-relaxed text-stone-700 sm:text-[13px]">{anomaly.body}</p>

                      <dl className="mt-3 flex flex-wrap gap-1.5">
                        {anomaly.fractions.map((fraction) => (
                          <div key={fraction.label} className="min-w-0 flex-1 basis-[calc(50%-0.375rem)] border border-stone-300 bg-white px-2.5 py-2 sm:basis-[calc(50%-0.375rem)] xl:basis-[calc(25%-0.375rem)]">
                            <dt className="break-keep text-[10px] font-bold leading-snug text-stone-500">{fraction.label}</dt>
                            <dd className="mt-0.5 whitespace-nowrap font-mono text-[12.5px] font-black leading-snug text-stone-900 tnum">{fraction.value}</dd>
                            <dd className="mt-0.5 whitespace-nowrap font-mono text-[9.5px] font-semibold text-stone-500">
                              {fraction.numerator}/{fraction.denominator} {fraction.unit}
                            </dd>
                            {fraction.href && fraction.path ? (
                              <dd className="mt-0.5">
                                <a
                                  href={fraction.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`GenRank 원문 페이지: ${fraction.path}`}
                                  className="flex min-w-0 items-start gap-0.5 font-mono text-[9.5px] font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                                >
                                  <span className="break-all">{genrankDisplayUrl(fraction.href)}</span> <ArrowUpRightIcon className="mt-0.5 h-2 w-2 shrink-0" />
                                </a>
                              </dd>
                            ) : null}
                          </div>
                        ))}
                      </dl>

                      <p className="mt-2 break-keep text-[10.5px] leading-relaxed text-stone-500">
                        <span className="mr-1.5 font-mono font-bold text-stone-700">근거</span>
                        {anomaly.evidence}
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                        {anomaly.links.map((link) => (
                          <a
                            key={`${anomaly.id}-${link.href}`}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex flex-wrap items-center gap-x-0.5 gap-y-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                          >
                            {link.label}{" "}
                            {link.href.startsWith("https://www.genrank.com") && (
                              <span className="break-all font-mono font-medium text-stone-500">{genrankDisplayUrl(link.href)}</span>
                            )}{" "}
                            <ArrowUpRightIcon className="h-2.5 w-2.5" />
                          </a>
                        ))}
                      </p>

                      {/* v9 실용 액션 — 역설의 주인공 브랜드를 실제 지도 검색 링크로 연결 */}
                      {anomaly.place && placeMapLinks.length > 0 && (
                        <div data-anomaly-map className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-dashed border-stone-300 pt-2 text-[11px]">
                          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">실용 액션</span>
                          <span className="font-bold text-stone-900">“{anomaly.place}” 지도에서 찾기</span>
                          {placeMapLinks.map((map) => (
                            <a
                              key={map.host}
                              href={map.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                            >
                              {map.label} <span className="font-mono text-[9.5px] font-medium text-stone-500">{map.host}</span>
                              <ArrowUpRightIcon className="h-2.5 w-2.5" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-3 border border-stone-300 bg-[#fbf9f3] px-4 py-4 text-xs font-semibold text-stone-600">
            이 업종은 GenRank 실측 응답이 아직 충분하지 않아 계산된 역설이 없습니다. 다른 업종 탭을 눌러 보세요.
          </p>
        )}
      </section>
    </>
  );
}
