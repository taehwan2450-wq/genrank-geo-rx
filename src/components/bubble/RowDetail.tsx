"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { BubbleRow, EntityOverview } from "@/lib/bubble";
import { displayUrl, formatPct, formatViews, gapTone } from "@/lib/bubble-format";
import type { RowActionData } from "@/lib/watch";
import { Sparkline } from "./Sparkline";
import { CopyLinkButton } from "./CopyLinkButton";
import { DetailActions } from "./DetailActions";

/**
 * 확장 상세(클라이언트) — v11: `<details>`가 실제로 펼쳐졌을 때만 내용을 렌더한다.
 * 첫 HTML/RSC 페이로드에서 14행 × 상세(스파크라인·채널 언급·질문 요약)를 덜어내
 * 홈 HTML을 400KB 아래로 가볍게 유지한다. (행 요약의 GenRank 원문 링크 14개는 SSR 그대로.)
 */

function ChannelBreakdown({ overview, models }: { overview: EntityOverview | null; models: { key: string; name: string; provider: string; weight: number }[] }) {
  if (!overview) {
    return <p className="text-[11px] text-stone-500">이 항목은 GenRank 채널별 언급 요약이 제공되지 않습니다.</p>;
  }
  const rows = models.map((m) => ({ ...m, stat: overview.channels?.[m.key] })).filter((m) => m.stat && m.stat.trials > 0);
  if (rows.length === 0) {
    return <p className="text-[11px] text-stone-500">최근 4주 GenRank 질문에서 이 채널들의 언급 기록이 없습니다.</p>;
  }
  return (
    <ul className="mt-2 space-y-1.5">
      {rows.map((m) => {
        const s = m.stat!;
        const rate = s.trials > 0 ? s.mentions / s.trials : 0;
        return (
          <li key={m.key} className="text-[11px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-bold text-stone-800">
                {m.name} <span className="font-normal text-stone-500">· {m.provider}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-stone-600">
                {s.mentions}/{s.trials}회 · {formatPct(rate)}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 w-full bg-stone-900/[0.07]">
              <div className="h-full bg-stone-800" style={{ width: `${Math.max(2, rate * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function QuestionList({ overview }: { overview: EntityOverview | null }) {
  if (!overview || overview.questions.length === 0) {
    return <p className="text-[11px] text-stone-500">표시할 실측 질문 요약이 없습니다.</p>;
  }
  return (
    <ol className="mt-2 space-y-1.5">
      {overview.questions.slice(0, 4).map((q, i) => (
        <li key={q.slug || i} className="flex gap-2 text-[11px] leading-snug">
          <span className="mt-px shrink-0 font-mono text-[10px] font-bold text-stone-400">{i + 1}</span>
          <div className="min-w-0">
            <p className="break-keep font-medium text-stone-800" title={q.text}>
              “{q.text}”
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-stone-500">
              포함률 <strong className="text-stone-700">{formatPct(q.inclusion)}</strong> · 평균{" "}
              <strong className="text-stone-700">{q.meanRank.toFixed(1)}위</strong>
              {overview.catMentions4w !== null ? ` · 이 업종 4주 언급 ${overview.catMentions4w}회` : ""}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function RowDetail({
  row,
  models,
  wikiFrom,
  wikiTo,
  actionData,
  nextBasisDate,
}: {
  row: BubbleRow;
  models: { key: string; name: string; provider: string; weight: number }[];
  wikiFrom: string;
  wikiTo: string;
  actionData: RowActionData;
  nextBasisDate: string;
}) {
  const tone = gapTone(row.gap);
  const color = tone === "gem" ? "var(--gem)" : "var(--bubble)";
  const days = row.wiki?.days ?? [];
  const total = row.wiki?.totalViews ?? 0;
  const avg = days.length > 0 ? Math.round(total / days.length) : 0;
  const from = days[0]?.date ?? wikiFrom;
  const to = days[days.length - 1]?.date ?? wikiTo;

  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const details = rootRef.current?.closest("details");
    if (!details) return;
    const sync = () => setOpen(details.hasAttribute("open"));
    sync();
    details.addEventListener("toggle", sync);
    return () => details.removeEventListener("toggle", sync);
  }, []);

  if (!open) {
    return <div ref={rootRef} hidden />;
  }

  return (
    <div ref={rootRef} className="ml-1 mb-3 grid gap-4 border-l-2 border-stone-900 pb-1 pl-3 pt-1 sm:ml-8 sm:grid-cols-2 sm:gap-x-6 sm:pl-4">
      <div>
        <h4 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">
          최근 30일 위키 조회 추이 <span className="font-sans tracking-normal text-stone-400">· {row.wiki?.title}</span>
        </h4>
        <div className="mt-1.5" style={{ color }}>
          <Sparkline days={days} label={`${row.name} 문서`} />
        </div>
        <p className="mt-1 font-mono text-[10px] text-stone-600">
          30일 합계 <strong className="text-stone-900">{formatViews(total)}</strong> · 일평균{" "}
          <strong className="text-stone-900">{formatViews(avg)}</strong> · {from} ~ {to}
          {row.wiki?.source === "snapshot" && <span className="text-stone-400"> · 스냅샷 {row.wiki.snapshotAsOf} 기준</span>}
        </p>
        {row.wiki && (
          <p className="mt-1 text-[10px] text-stone-500">출처: Wikimedia Pageviews API (ko.wikipedia · all-access · user, 봇 제외)</p>
        )}

        <h4 className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">GenRank 실측 질문 요약</h4>
        <QuestionList overview={row.overview} />
      </div>

      <div>
        <h4 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">
          GenRank AI 6채널 언급 <span className="font-sans tracking-normal text-stone-400">· 최근 4주 질문 기준</span>
        </h4>
        <ChannelBreakdown overview={row.overview} models={models} />

        <div className="mt-4 border-t border-stone-900/10 pt-2.5">
          <h4 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">출처 링크 2종</h4>
          <div className="mt-1 flex flex-col gap-1 text-[11px] font-bold leading-snug">
            <a
              href={row.genrankUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-stone-800 underline decoration-stone-900/40 underline-offset-2 hover:decoration-stone-900"
            >
              GenRank 원문 · {displayUrl(row.genrankUrl)} ↗
            </a>
            {row.wiki && (
              <a
                href={row.wiki.url}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-stone-800 underline decoration-stone-900/40 underline-offset-2 hover:decoration-stone-900"
              >
                위키백과 문서 · {displayUrl(row.wiki.url).replace(/%20/g, " ")} ↗
              </a>
            )}
          </div>
        </div>

        <div className="mt-3 border-t border-stone-900/10 pt-2.5">
          <h4 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">바로 할 일</h4>
          <DetailActions data={actionData} nextBasisDate={nextBasisDate} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-900/10 pt-2.5">
          <Link
            href={row.shareUrl}
            className="inline-flex min-h-[44px] items-center border border-stone-900 px-3.5 text-xs font-bold text-stone-900 transition hover:bg-stone-900 hover:text-stone-50"
          >
            이 결과 카드 공유하기 →
          </Link>
          <CopyLinkButton path={row.shareUrl} />
        </div>
      </div>
    </div>
  );
}
