"use client";

import { useMemo, useState } from "react";
import {
  challengeUrl,
  displayUrl,
  randomGuessPercentileText,
  shareCardImagePath,
  shareResultText,
} from "@/lib/share";
import { ArrowUpRightIcon, CheckIcon } from "./Icons";

/**
 * 정답을 고른 직후 나오는 「내 AI 인용 감별 결과 카드」 (v9).
 * - 점수(정답/시도) · 3지선다 무작위 추측 대비 상위 % · 질문 · 고정 도전장 주소를 한 장의 카드로 보여 준다.
 * - 도전장 링크 복사 / 공유하기(Web Share) / 결과 카드 PNG(/api/og) 열기.
 * - 같은 도전장 주소는 누구에게나 같은 문제·같은 결과(측정 주차·답변 고정)를 준다.
 */
export default function ShareResultCard({
  categoryKey,
  categoryName,
  questionSlug,
  questionText,
  weekLabel,
  cardIndexInQuestion,
  correct,
  answered,
}: {
  categoryKey: string;
  categoryName: string;
  questionSlug: string;
  questionText: string;
  weekLabel: string;
  cardIndexInQuestion: number;
  correct: number;
  answered: number;
}) {
  const [copied, setCopied] = useState<"link" | "text" | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const url = useMemo(() => challengeUrl(categoryKey, questionSlug, cardIndexInQuestion), [categoryKey, questionSlug, cardIndexInQuestion]);
  const pctText = randomGuessPercentileText(correct, answered);
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const text = useMemo(
    () => shareResultText({ correct, answered, questionText, url, weekLabel }),
    [correct, answered, questionText, url, weekLabel],
  );
  const cardPng = useMemo(
    () => shareCardImagePath({ correct, answered, questionText, weekLabel }),
    [correct, answered, questionText, weekLabel],
  );

  const copyText = async (value: string, kind: "link" | "text") => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setCopied(kind);
      setShareNote(null);
      window.setTimeout(() => setCopied((prev) => (prev === kind ? null : prev)), 2600);
    } catch {
      setShareNote("브라우저가 클립보드를 막았습니다. 주소를 길게 눌러 복사해 주세요: " + url);
    }
  };

  const shareNative = async () => {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title: "AI 인용 감별 도전장", text, url });
        setShareNote("공유 창을 열었습니다.");
        return;
      }
    } catch {
      // 사용자가 공유 창을 닫은 경우 등 — 아래 복사로 넘어가지 않고 그대로 둔다.
      return;
    }
    await copyText(text, "text");
  };

  return (
    <div data-share-card className="mt-3 border-2 border-stone-900 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-stone-900 bg-stone-900 px-3 py-1.5 text-stone-50">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-300">내 결과 카드 · 친구에게 도전장 보내기</p>
        <span className="shrink-0 font-mono text-[10px] font-bold text-stone-300">{weekLabel} 실측</span>
      </div>

      <div className="px-3.5 pb-3 pt-2.5 sm:px-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">AI 인용 감별 점수</p>
            <p data-share-score className="display-serif text-[34px] font-black leading-none text-stone-950 sm:text-[38px]">
              <span className="text-orange-700">{correct}</span>
              <span className="text-stone-400">/</span>
              {answered}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] text-stone-500">3지선다 무작위 추측 기준</p>
            <p data-share-percentile className="mt-0.5 text-[13px] font-black leading-tight text-stone-900">
              {pctText ?? "도전장"}
            </p>
            <p className="text-[10.5px] font-semibold text-stone-500">정답률 {accuracy}%</p>
          </div>
        </div>

        <div className="mt-2 border-t border-stone-200 pt-2">
          <p className="break-keep text-[12.5px] font-bold leading-snug text-stone-900">“{questionText}”</p>
          <p className="mt-0.5 text-[10.5px] font-semibold text-stone-500">
            {categoryName} · 2026-52주 GenRank 실측 AI 답변 · 고정 도전장 주소
          </p>
          <p data-share-url className="mt-0.5 break-all font-mono text-[10.5px] font-bold text-orange-800">
            {displayUrl(url)}
          </p>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          <button
            id="share-copy-link"
            type="button"
            onClick={() => copyText(url, "link")}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded bg-stone-900 px-3 text-xs font-extrabold text-stone-50 transition hover:bg-orange-800"
          >
            {copied === "link" ? <CheckIcon className="h-3.5 w-3.5" /> : null}
            {copied === "link" ? "도전장 링크 복사됨" : "도전장 링크 복사"}
          </button>
          <button
            id="share-native"
            type="button"
            onClick={shareNative}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded border border-stone-900 bg-white px-3 text-xs font-extrabold text-stone-900 transition hover:bg-orange-50"
          >
            {copied === "text" ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : null}
            {copied === "text" ? "점수 카드 복사됨" : "공유하기"}
          </button>
          <a
            id="share-card-png"
            href={cardPng}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded border border-orange-700 bg-white px-3 text-xs font-extrabold text-orange-800 transition hover:bg-orange-50"
          >
            결과 카드 이미지 열기 <ArrowUpRightIcon className="h-3 w-3" />
          </a>
        </div>

        <p aria-live="polite" data-share-note className="mt-1.5 min-h-4 break-keep text-[10.5px] font-semibold leading-relaxed text-stone-500">
          {shareNote
            ? shareNote
            : copied === "link"
              ? "도전장 주소가 복사되었습니다. 같은 링크는 누구에게나 같은 문제·같은 결과를 줍니다."
              : copied === "text"
                ? "점수 문구와 도전장 링크가 복사되었습니다."
                : "결과 카드 이미지는 /api/og가 그려 주는 1200×630 PNG입니다. 같은 도전장 주소 = 같은 문제·같은 결과."}
        </p>
      </div>
    </div>
  );
}
