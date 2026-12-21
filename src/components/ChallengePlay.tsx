"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { genrankDisplayUrl, mapSearchLinks } from "@/lib/links";
import type { QuizCard } from "@/lib/quiz";
import { challengePath } from "@/lib/share";
import { ArrowUpRightIcon, CheckIcon } from "./Icons";
import ShareResultCard from "./ShareResultCard";
import { cn } from "./ui";

const OPTION_LABEL = ["A", "B", "C", "D"];

/**
 * 도전장 페이지(/play/{업종}/{질문 슬러그})의 3지선다 놀이터 (v9).
 * - 친구가 보낸 질문 그대로, 같은 카드 순서·같은 정답으로 풀고 결과 카드를 다시 보낼 수 있다.
 * - 같은 질문에 카드가 여러 개면 ?c=N (0부터)으로 고른다.
 */
export default function ChallengePlay({
  categoryKey,
  categoryName,
  slug,
  questionHref,
  weekLabel,
  cards,
}: {
  categoryKey: string;
  categoryName: string;
  slug: string;
  questionHref: string;
  weekLabel: string;
  cards: QuizCard[];
}) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const raw = Number(new URLSearchParams(window.location.search).get("c") ?? "0");
      if (Number.isFinite(raw) && raw > 0 && raw < cards.length) setIndex(Math.floor(raw));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [cards.length]);

  const card = cards[index] ?? cards[0];
  const selected = card ? picked[card.id] : undefined;
  const answered = typeof selected === "number";
  const isCorrect = answered && selected === card.correctIndex;
  const mapLinks = card.leadEntity ? mapSearchLinks(card.leadEntity) : [];

  const switchCard = (next: number) => {
    if (next === index) return;
    setIndex(next);
    window.history.replaceState(null, "", challengePath(categoryKey, slug, next));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!card) return null;

  return (
    <div ref={topRef} className="mt-4 scroll-mt-20">
      <div className="border border-stone-900 bg-[#fbf9f3]">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-stone-900 bg-stone-900 px-3.5 py-2.5 text-stone-50 sm:px-4">
          <p className="flex flex-wrap items-center gap-x-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-orange-300 sm:text-[11px] sm:tracking-[0.14em]">
            친구가 보낸 AI 인용 도전장
            <span className="text-stone-400">· {weekLabel} 실측 GenRank 답변</span>
          </p>
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold">
            <span className="border border-stone-600 px-2 py-1 text-stone-100">{categoryName}</span>
            <span className="border border-stone-600 px-2 py-1 text-stone-300">3지선다</span>
          </div>
        </div>

        <div className="px-3.5 pb-4 pt-3 sm:px-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-700 sm:text-[10.5px]">
            Q · 실제 AI 질문 {cards.length > 1 ? `· 카드 ${index + 1}/${cards.length}` : ""}
          </p>
          <h2 className="display-serif mt-1 break-keep text-[22px] font-black leading-[1.25] tracking-tight text-stone-950 sm:text-[27px]">
            “{card.questionText}”
          </h2>
          <p className="mt-1.5 break-keep text-[12.5px] font-semibold leading-snug text-stone-600 sm:text-[13px]">
            {weekLabel} GenRank가 수집한 AI 답변 중, 이 질문에 <b className="text-stone-900">실제로 답하며 출처를 단 문장</b>은 어느 것일까요? (오답 1개는 미인용 홍보 문장)
          </p>

          <ul className="mt-3 grid gap-2">
            {card.options.map((option, optionIndex) => {
              const isAnswer = optionIndex === card.correctIndex;
              const isPicked = optionIndex === selected;
              return (
                <li key={`${card.id}-${optionIndex}`}>
                  <button
                    type="button"
                    data-challenge-option={optionIndex}
                    disabled={answered}
                    onClick={() => setPicked((prev) => (card.id in prev ? prev : { ...prev, [card.id]: optionIndex }))}
                    className={cn(
                      "flex min-h-[52px] w-full items-start gap-3 border px-3 py-3 text-left transition active:translate-y-px sm:px-3.5",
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
                      {answered && isAnswer ? <CheckIcon className="h-3.5 w-3.5" /> : answered && isPicked && !isAnswer ? "×" : OPTION_LABEL[optionIndex]}
                    </span>
                    <span className="min-w-0 break-keep text-[14px] font-semibold leading-relaxed sm:text-[14.5px]">{option.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {answered && (
            <div id="challenge-reveal" aria-live="polite" className="mt-3 border-t-2 border-stone-900 pt-3">
              <p className={cn("display-serif break-keep text-[19px] font-black leading-snug sm:text-xl", isCorrect ? "text-emerald-800" : "text-rose-800")}>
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
                      <a href={card.weekHref} target="_blank" rel="noopener noreferrer" className="ml-1 inline-block break-all font-mono text-[10.5px] font-semibold text-orange-800 underline decoration-orange-300 underline-offset-2">
                        {genrankDisplayUrl(card.weekHref)} ↗
                      </a>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="mt-2.5 border-l-2 border-orange-700 bg-white px-3 py-2.5">
                <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">근거 원문 발췌 · {card.channelName} 실제 답변</p>
                <p className="mt-1 break-keep text-[13px] leading-relaxed text-stone-800">“{card.excerpt}”</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <a href={card.questionHref} target="_blank" rel="noopener noreferrer" className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">
                    GenRank 질문 페이지 원문 <span className="break-all font-mono font-medium text-stone-500">{genrankDisplayUrl(card.questionHref)}</span> <ArrowUpRightIcon className="h-2.5 w-2.5" />
                  </a>
                  {card.citationUrl && (
                    <a href={card.citationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-stone-700 underline decoration-stone-300 underline-offset-2 hover:text-orange-800">
                      AI가 실제로 인용한 페이지{card.citationTitle ? ` “${card.citationTitle.slice(0, 40)}”` : ""} <ArrowUpRightIcon className="h-2.5 w-2.5" />
                    </a>
                  )}
                </p>
              </div>

              {card.leadEntity && mapLinks.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-dashed border-stone-300 pt-2 text-[11px]">
                  <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">답변이 언급한 곳 지도에서 보기</span>
                  <span className="font-bold text-stone-900">“{card.leadEntity}”</span>
                  {mapLinks.map((map) => (
                    <a key={map.host} href={map.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950">
                      {map.label} <span className="font-mono text-[9.5px] font-medium text-stone-500">{map.host}</span> <ArrowUpRightIcon className="h-2.5 w-2.5" />
                    </a>
                  ))}
                </div>
              )}

              <div className="mt-1.5 space-y-0.5">
                {card.options.map((option, optionIndex) =>
                  option.kind !== "answer" ? (
                    <p key={`note-${optionIndex}`} className="break-keep text-[11px] leading-relaxed text-stone-500">
                      <span className="mr-1 font-mono font-bold text-stone-600">{OPTION_LABEL[optionIndex]} 오답</span>
                      {option.note}
                    </p>
                  ) : null,
                )}
              </div>

              <ShareResultCard
                categoryKey={categoryKey}
                categoryName={categoryName}
                questionSlug={slug}
                questionText={card.questionText}
                weekLabel={card.weekLabel}
                cardIndexInQuestion={index}
                correct={isCorrect ? 1 : 0}
                answered={1}
              />
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-300 pt-3">
            {cards.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-500">같은 질문 다른 카드</span>
                {cards.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    data-challenge-card={i}
                    onClick={() => switchCard(i)}
                    aria-pressed={i === index}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full border px-3 text-[11.5px] font-extrabold transition",
                      i === index ? "border-stone-900 bg-stone-900 text-stone-50" : "border-stone-400 bg-white text-stone-700 hover:border-orange-700 hover:text-orange-800",
                    )}
                  >
                    카드 {i + 1}
                  </button>
                ))}
              </div>
            )}
            <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded bg-orange-700 px-4 text-[13px] font-extrabold text-white transition hover:bg-orange-800">
              나도 오늘의 문제 풀기 →
            </Link>
            <a href={questionHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded border border-stone-900 bg-white px-4 text-[12px] font-extrabold text-stone-900 transition hover:bg-stone-100">
              GenRank 질문 원문 <span className="break-all font-mono text-[10px] font-medium text-stone-500">{genrankDisplayUrl(questionHref)}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
