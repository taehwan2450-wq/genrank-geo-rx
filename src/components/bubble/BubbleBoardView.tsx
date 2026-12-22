import Link from "next/link";
import {
  buildReceiptBoardData,
  type BubbleBoard,
  type BubbleRow,
  type CrossItem,
  type NewsHeadline,
} from "@/lib/bubble";
import { formatGap, formatViews, gapTone, gapWord, ratioKo } from "@/lib/bubble-format";
import { dDayLabel, kstTodayYmd, nextMeasurementWeek } from "@/lib/week";
import type { RowActionData } from "@/lib/watch";
import { RowDetail } from "./RowDetail";
import { RevisitBar } from "./RevisitBar";
import { ScaleReceipt } from "./ScaleReceipt";

function actionDataFor(row: BubbleRow, board: BubbleBoard, counterName: string | null): RowActionData {
  return {
    categoryKey: board.category.key,
    categoryName: board.category.name,
    slug: row.slug,
    name: row.name,
    aiRank: row.aiRank,
    publicRank: row.publicRank,
    gap: row.gap,
    totalViews: row.wiki?.totalViews ?? null,
    weekIso: board.week?.isoLabel ?? "측정 주차",
    weekStart: board.weekStart,
    sharePath: row.shareUrl,
    counterName,
  };
}

/* ─────────────────────────── 작은 그래픽(인라인 SVG) ─────────────────────────── */

function BubbleGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className={className}>
      <circle cx="6.5" cy="9" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="4.2" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="5" cy="7.4" r="0.9" fill="currentColor" />
    </svg>
  );
}

function GemGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className={className}>
      <path d="M4.2 2.4h7.6L15 6.2 8 14 1 6.2 4.2 2.4Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M1.4 6.2h13.2M5.6 2.6 4 6.2 8 13.6 12 6.2 10.4 2.6" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

/* ─────────────────────────── 헤더 ─────────────────────────── */

function SiteHeader() {
  return (
    <header className="border-b border-stone-100/15 bg-stone-900 text-stone-100">
      <div className="mx-auto flex h-11 max-w-6xl items-center justify-between gap-3 px-4 sm:h-12 sm:px-6">
        <Link href="/" className="flex min-h-[44px] items-center gap-2.5" aria-label="AI 거품 판독기 홈">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-stone-100/60 font-mono text-[10px] font-black tracking-tight">
            BD
          </span>
          <span className="display-serif text-[15px] font-black leading-none tracking-tight text-stone-50 sm:text-[17px]">
            AI 거품 판독기
          </span>
          <span className="hidden text-[11px] font-medium text-stone-400 md:inline">발행 전 10초 팩트 영수증 · 사람들(한국어 위키 30일) vs AI 6곳</span>
        </Link>
        <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-stone-400 sm:text-[10px]">
          GenRank 2027 · 0197
        </span>
      </div>
    </header>
  );
}

/* ─────────────────────────── 업종 탭 ─────────────────────────── */

function CategoryTabs({ board, activeKey }: { board: BubbleBoard; activeKey: string }) {
  return (
    <nav aria-label="업종 선택" className="-mx-4 mt-1 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:mt-1.5 sm:px-0">
      {board.categories.map((c) => {
        const active = c.key === activeKey;
        return (
          <Link
            key={c.key}
            href={`/?c=${c.key}`}
            aria-current={active ? "page" : undefined}
            scroll={false}
            className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap border px-3.5 font-mono text-[12px] font-bold transition ${
              active
                ? "border-stone-900 bg-stone-900 text-stone-50"
                : "border-stone-900/25 bg-[#fbf9f3] text-stone-700 hover:border-stone-900 hover:text-stone-900"
            }`}
          >
            {c.name}
          </Link>
        );
      })}
    </nav>
  );
}

/* ─────────────────────────── 오늘의 뉴스감 1위 (전 업종 자동 계산) ─────────────────────────── */

function NewsFlash({ news }: { news: NewsHeadline }) {
  const vt = news.top?.viewsTop ?? null;
  const t = news.top;
  if (!t || !vt) return null;
  return (
    <section
      aria-label="오늘의 뉴스감 1위 — 전 업종 자동 계산"
      data-testid="news-flash"
      className="mt-2 border-y-2 border-stone-900 py-2"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="bg-[#b3261e] px-1.5 py-0.5 font-mono text-[9.5px] font-black uppercase tracking-[0.08em] text-white">
          오늘의 뉴스감 1위
        </span>
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-stone-500 sm:hidden">
          전 업종 {news.categoryCount}개 · 일치 {news.aiOneMatchCount}/{news.categoryCount}
        </span>
        <span className="hidden font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-stone-500 sm:inline">
          전 업종 {news.categoryCount}개 · {news.itemsTotal}개 항목 자동 계산 (스냅샷 {news.asOf}) · AI 1위=조회수 1위 일치{" "}
          <strong className="text-stone-800">
            {news.aiOneMatchCount}/{news.categoryCount}
          </strong>
        </span>
      </div>
      <h2
        data-testid="news-headline"
        className="display-serif mt-1 break-keep text-[17.5px] font-black leading-[1.12] tracking-tight text-stone-900 sm:text-[25px]"
      >
        {news.headline}
      </h2>
      <p data-testid="news-subline" className="mt-0.5 break-keep font-mono text-[10.5px] font-bold leading-snug text-stone-700 sm:text-[12px]">
        {news.subline}
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-bold leading-snug">
        <Link
          href={`/?c=${t.categoryKey}&e=${encodeURIComponent(vt.slug)}#scale`}
          className="inline-flex min-h-[30px] items-center bg-stone-900 px-2.5 text-stone-50 transition hover:bg-stone-700"
        >
          이 항목 저울에 올려 판독 →
        </Link>
        <a
          href={vt.genrankUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[30px] items-center break-all text-stone-800 underline decoration-stone-900/40 underline-offset-2 hover:decoration-stone-900"
        >
          GenRank 원문 ↗
        </a>
        <a
          href={vt.wikiUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[30px] items-center text-stone-800 underline decoration-stone-900/40 underline-offset-2 hover:decoration-stone-900"
        >
          위키백과 문서 ↗
        </a>
        <span className="hidden font-mono text-[9px] font-medium text-stone-500 sm:inline">
          선정 규칙: 업종별 &apos;AI 1위 항목의 30일 위키 조회수&apos;와 &apos;그 업종 조회수 1위&apos;의 절대 차(회)가 가장 큰 업종
        </span>
      </div>
    </section>
  );
}

/* ─────────────────────────── 괴리 바 ─────────────────────────── */

function GapBar({ row, maxAbsGap }: { row: BubbleRow; maxAbsGap: number }) {
  const gap = row.gap ?? 0;
  const pct = Math.min(100, (Math.abs(gap) / Math.max(1, maxAbsGap)) * 100);
  const half = pct / 2;
  const isBubble = gap > 0;
  return (
    <div
      className="relative h-2.5 w-full bg-stone-900/[0.06]"
      role="img"
      aria-label={
        row.gap === null
          ? `${row.name}: 위키 집계 제외`
          : `${row.name}: AI ${row.aiRank}위, 대중 ${row.publicRank}위, 격차 ${formatGap(row.gap)}`
      }
    >
      <span className="absolute left-1/2 top-[-3px] h-[calc(100%+6px)] w-px bg-stone-900/40" />
      {gap !== 0 && (
        <span
          className="absolute top-0 h-full"
          style={{
            left: isBubble ? "50%" : `${50 - half}%`,
            width: `${Math.max(half, 2)}%`,
            backgroundColor: isBubble ? "var(--bubble)" : "var(--gem)",
          }}
        />
      )}
    </div>
  );
}

function VerdictTag({ row }: { row: BubbleRow }) {
  const tone = gapTone(row.gap);
  if (tone === "excluded") {
    return <span className="border border-stone-300 px-1.5 py-px font-mono text-[9px] font-bold text-stone-500">위키 집계 제외</span>;
  }
  if (tone === "bubble") {
    return <span className="bg-[color:var(--bubble-soft)] px-1.5 py-px font-mono text-[10px] font-black text-[color:var(--bubble)]">거품 {formatGap(row.gap)}</span>;
  }
  if (tone === "gem") {
    return <span className="bg-[color:var(--gem-soft)] px-1.5 py-px font-mono text-[10px] font-black text-[color:var(--gem)]">보석 {formatGap(row.gap)}</span>;
  }
  return <span className="border border-stone-300 px-1.5 py-px font-mono text-[9px] font-bold text-stone-600">균형 {formatGap(row.gap)}</span>;
}

/* ─────────────────────────── 원문 출처 인덱스(접힌 서랍): 1:1 괴리 순위표 ─────────────────────────── */

function BoardRow({ row, board, nextBasisDate }: { row: BubbleRow; board: BubbleBoard; nextBasisDate: string }) {
  const tone = gapTone(row.gap);
  const gapColor = tone === "bubble" ? "var(--bubble)" : tone === "gem" ? "var(--gem)" : "var(--stone-muted)";
  const prev = row.previousRank;
  const prevNote = prev !== null && prev !== undefined && prev !== row.aiRank ? (prev > row.aiRank ? ` (전주 ${prev}위↑)` : ` (전주 ${prev}위↓)`) : "";
  const counterName = tone === "bubble" ? board.gem?.name ?? null : tone === "gem" ? board.bubble?.name ?? null : null;

  return (
    <li data-testid={`row-${row.slug}`} data-verdict={tone} className="group">
      <details className="open:bg-stone-900/[0.025]">
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-2 px-0.5 py-2 transition hover:bg-stone-900/[0.035] sm:gap-3 [&::-webkit-details-marker]:hidden">
          <span className="w-7 shrink-0 text-right font-mono text-[17px] font-black leading-none text-stone-900 sm:text-[19px]">
            {row.aiRank}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="display-serif text-[15px] font-bold leading-tight text-stone-900 sm:text-[17px]">{row.name}</span>
              <VerdictTag row={row} />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] leading-tight text-stone-500">
              <span>
                AI <strong className="text-stone-700">{row.aiRank}위</strong>
                {prevNote}
              </span>
              {row.wiki ? (
                <span>
                  위키 30일 <strong className="text-stone-800">{formatViews(row.wiki.totalViews)}</strong> · 대중{" "}
                  <strong className="text-stone-800">{row.publicRank}위</strong>
                </span>
              ) : (
                <span>한국어 위키 문서 미연결 · 집계 제외</span>
              )}
              <a
                href={row.genrankUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${row.name} GenRank 원문`}
                className="genrank-mini"
              >
                genrank.com ↗
              </a>
            </div>
            <div className="mt-1 sm:hidden">
              <GapBar row={row} maxAbsGap={board.maxAbsGap} />
            </div>
          </div>
          <div className="hidden w-[34%] max-w-[300px] shrink-0 sm:block">
            <GapBar row={row} maxAbsGap={board.maxAbsGap} />
          </div>
          <div className="w-[70px] shrink-0 text-right sm:w-[84px]">
            <div className="font-mono text-[12px] font-black leading-none sm:text-[13px]" style={{ color: gapColor }}>
              {formatGap(row.gap)}
            </div>
            <div className="mt-0.5 font-mono text-[9px] leading-none text-stone-500">{gapWord(row.gap)}</div>
          </div>
          <span
            aria-hidden="true"
            className="w-4 shrink-0 text-center font-mono text-[10px] text-stone-400 transition group-open:rotate-180"
          >
            ▼
          </span>
        </summary>

        {row.wiki ? (
          <RowDetail
            row={{
              ...row,
              overview: row.overview
                ? {
                    ...row.overview,
                    questions: row.overview.questions.slice(0, 4).map((q) => ({ ...q, models: {} })),
                    trend: [],
                  }
                : null,
            }}
            models={board.models}
            wikiFrom={board.wikiFrom}
            wikiTo={board.wikiTo}
            actionData={actionDataFor(row, board, counterName)}
            nextBasisDate={nextBasisDate}
          />
        ) : (
          <div className="ml-1 mb-3 border-l-2 border-stone-300 pb-1 pl-3 pt-1 text-[11px] leading-relaxed text-stone-600 sm:ml-8 sm:pl-4">
            한국어 위키백과에서 이 항목에 맞는 단일 문서를 확인할 수 없어(문서 없음·동음이의) 조회수 집계에서 제외했습니다. AI
            순위는 GenRank 실측값 그대로입니다.{" "}
            <a href={row.genrankUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
              GenRank 원문 ↗
            </a>
          </div>
        )}
      </details>
    </li>
  );
}

function SourceIndexDrawer({
  board,
  nextBasisDate,
}: {
  board: BubbleBoard;
  nextBasisDate: string;
}) {
  const bubbleName = board.bubble?.name ?? null;
  const gemName = board.gem?.name ?? null;
  return (
    <details data-testid="table-drawer" className="mt-5 scroll-mt-4 sm:mt-7">
      <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-2 border-y-2 border-stone-900 py-2 transition hover:bg-stone-900/[0.03] [&::-webkit-details-marker]:hidden">
        <span className="display-serif text-[16px] font-black leading-tight sm:text-[20px]">
          원문 출처 인덱스 · 1:1 괴리 순위표
          <span className="ml-2 font-sans text-[11px] font-bold text-stone-500 sm:text-[13px]">
            {board.category.name} {board.rows.length}개 항목 전체 펼치기
          </span>
        </span>
        <span className="shrink-0 font-mono text-[10px] font-bold text-stone-500">▼ 펼치기</span>
      </summary>

      <div className="pt-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="display-serif text-[16px] font-black leading-tight sm:text-[20px]">
            1:1 괴리 순위표
            <span className="ml-2 font-sans text-[12px] font-bold text-stone-500 sm:text-[13px]">{board.category.name}</span>{" "}
            <a
              href={board.category.genrankUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="category-genrank-link"
              aria-label={`GenRank ${board.category.name} 카테고리 원문`}
              className="genrank-cat ml-1 inline-flex min-h-[26px] items-center whitespace-nowrap font-mono text-[10px] font-bold"
            >
              GenRank 카테고리 원문 ↗
            </a>
          </h3>
          <p className="font-mono text-[10px] leading-snug text-stone-500">
            AI 순위 {board.weekStart} 주간 GenRank · 위키 30일 {board.wikiFrom.slice(5)}~{board.wikiTo.slice(5)} · 매핑{" "}
            {board.mappedCount}/{board.rows.length}
          </p>
        </div>
        <p className="mt-1 break-keep text-[12px] leading-snug text-stone-600">
          {board.category.blurb} <span className="text-stone-500">행을 누르면 30일 조회 추이·AI 6채널 언급·출처가 열립니다.</span>
        </p>

        <div className="mt-2 flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.08em] text-stone-500">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-3" style={{ background: "var(--gem)" }} /> 보석(대중 &gt; AI)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-3" style={{ background: "var(--bubble)" }} /> 거품(AI &gt; 대중)
          </span>
          <span className="ml-auto hidden sm:inline">좌우 막대: 격차 계단 수</span>
        </div>

        <ol className="mt-1.5 divide-y divide-stone-900/15 border-y-2 border-stone-900">
          {board.rows.map((row) => (
            <BoardRow
              key={`${board.category.key}-${row.slug}`}
              row={row}
              board={board}
              nextBasisDate={nextBasisDate}
            />
          ))}
        </ol>
        <p className="mt-2 break-keep text-[10.5px] leading-relaxed text-stone-500">
          대중 순위는 이 표에 실린 위키 문서 연결 항목 {board.mappedCount}개 가운데 30일 조회수 순위입니다(전체 업종 브랜드{" "}
          {board.category.brandCount ?? "–"}개 중 순위가 아닙니다). 위키 문서가 없거나 동음이의로 특정할 수 없는 항목은 억지로 추정하지
          않고 “위키 집계 제외”로 표시합니다. 이번 주 최대 거품 {bubbleName ?? "–"} · 최대 보석 {gemName ?? "–"}.
        </p>
      </div>
    </details>
  );
}

/* ─────────────────────────── 전 업종 총결산 ─────────────────────────── */

function CrossList({ title, tone, items }: { title: string; tone: "bubble" | "gem"; items: CrossItem[] }) {
  const color = tone === "bubble" ? "var(--bubble)" : "var(--gem)";
  return (
    <div className="border border-stone-900/20 bg-[#fbf9f3] p-3.5 sm:p-4" data-testid={`cross-${tone}`}>
      <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-black uppercase tracking-[0.1em]" style={{ color }}>
        {tone === "bubble" ? <BubbleGlyph /> : <GemGlyph />}
        {title}
      </h3>
      <ol className="mt-2 divide-y divide-stone-900/10">
        {items.map((it, i) => (
          <li key={`${it.categoryKey}-${it.slug}`} className="flex items-start gap-2.5 py-2 first:pt-1 last:pb-0">
            <span className="display-serif mt-px w-5 shrink-0 text-[20px] font-black leading-none text-stone-300">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <Link href={it.shareUrl} className="display-serif text-[15px] font-bold leading-tight text-stone-900 underline decoration-stone-900/25 underline-offset-2 hover:decoration-stone-900">
                  {it.name}
                </Link>
                <span className="border border-stone-900/20 px-1 font-mono text-[9px] font-bold text-stone-600">{it.categoryName}</span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] leading-snug text-stone-600">
                AI <strong className="text-stone-800">{it.aiRank}위</strong> → 대중{" "}
                <strong className="text-stone-800">{it.publicRank}위</strong> ·{" "}
                <strong style={{ color }}>{formatGap(it.gap)}</strong> · 30일 {formatViews(it.totalViews)}
              </p>
            </div>
            <Link
              href={`/?c=${it.categoryKey}`}
              className="shrink-0 self-center border border-stone-900/25 px-2 py-1 font-mono text-[9px] font-bold text-stone-600 hover:border-stone-900 hover:text-stone-900"
              aria-label={`${it.categoryName} 업종 저울 보기`}
            >
              업종 보기
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function CrossBoard({
  news,
  cross,
}: {
  news: NewsHeadline;
  cross: { bubbles: CrossItem[]; gems: CrossItem[]; asOf: string };
}) {
  return (
    <section id="cross" className="mt-8 scroll-mt-4 sm:mt-11" aria-label="전 업종 자동 발견과 총결산">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t-2 border-stone-900 pt-4">
        <h2 className="display-serif text-[19px] font-black leading-tight sm:text-[24px]">
          이번 주 전 업종 총결산
          <span className="ml-2 font-sans text-[12px] font-bold text-stone-500 sm:text-[14px]">8개 업종 횡단 발견</span>
        </h2>
        <p className="font-mono text-[10px] text-stone-500">
          스냅샷 {cross.asOf} 기준 · 업종 {news.categoryCount}곳 · {news.itemsTotal}개 항목(위키 연결 {news.mappedTotal})
        </p>
      </div>

      {/* 자동 계산 발견 1: AI 1위 vs 조회수 1위 불일치 */}
      <div data-testid="cross-mismatch" className="mt-2.5 border border-stone-900/20 bg-[#fbf9f3] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-mono text-[11px] font-black uppercase tracking-[0.1em] text-[#b3261e]">
            자동 계산 발견 ① · AI 1위와 사람들 1위가 같은 업종
          </h3>
          <p className="font-mono text-[10px] font-bold text-stone-600">
            <strong className="text-stone-900">
              {news.aiOneMatchCount}/{news.categoryCount}
            </strong>{" "}
            업종 일치
          </p>
        </div>
        <p className="mt-1 break-keep text-[12.5px] font-bold leading-snug text-stone-800">
          AI 6곳이 1위로 민 항목이 한국어 위키 30일 실제 조회수 1위와 같은 업종은{" "}
          <strong className="font-black text-stone-900">{news.aiOneMatchCount}곳</strong>입니다. 업종마다 AI 1위를 실제 조회수 1위가
          몇 배 앞서는지 실측값으로 계산했습니다.
        </p>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left font-mono text-[10.5px] sm:min-w-0">
            <thead>
              <tr className="border-b border-stone-900/40 text-[9px] uppercase tracking-[0.06em] text-stone-500">
                <th className="py-1 pr-2 font-bold">업종</th>
                <th className="py-1 pr-2 font-bold">AI 1위 (GenRank)</th>
                <th className="py-1 pr-2 text-right font-bold">위키 30일</th>
                <th className="py-1 pr-2 font-bold">사람들 1위 (조회수)</th>
                <th className="py-1 pr-2 text-right font-bold">위키 30일</th>
                <th className="py-1 text-right font-bold">배수</th>
              </tr>
            </thead>
            <tbody>
              {news.facts.map((f) => (
                <tr key={f.categoryKey} className="border-b border-stone-900/10">
                  <td className="py-1 pr-2 font-sans font-bold text-stone-800">{f.categoryName}</td>
                  <td className="py-1 pr-2 text-stone-800">{f.aiTop?.name ?? "–"}</td>
                  <td className="py-1 pr-2 text-right tabular-nums text-stone-600">{f.aiTop ? `${f.aiTop.views.toLocaleString("ko-KR")}회` : "–"}</td>
                  <td className="py-1 pr-2 text-stone-800">
                    {f.viewsTop ? `${f.viewsTop.name} (AI ${f.viewsTop.aiRank}위 · ${formatGap(f.viewsTop.gap)})` : "–"}
                  </td>
                  <td className="py-1 pr-2 text-right tabular-nums text-stone-600">{f.viewsTop ? `${f.viewsTop.views.toLocaleString("ko-KR")}회` : "–"}</td>
                  <td className="py-1 text-right font-black" style={{ color: f.matches ? "var(--stone-muted)" : "var(--bubble)" }}>
                    {f.ratio !== null ? `${ratioKo(f.ratio)}배` : "–"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 font-mono text-[9px] leading-snug text-stone-500">
          배수 = 같은 업종 &apos;사람들 1위(위키 30일 조회수)&apos; ÷ &apos;AI 1위&apos; 조회수. Wikimedia Pageviews API(ko.wikipedia ·
          all-access · user, 봇 제외) 30일 합계와 GenRank API v2 주간 순위(2026-52주) 응답으로 계산.
        </p>
      </div>

      {/* 자동 계산 발견 2: 최대 격차 배수 + 최대 거품/보석 */}
      <div className="mt-2.5 grid gap-2.5 md:grid-cols-3 md:gap-4" data-testid="cross-facts">
        <div className="border border-stone-900/20 bg-[#fbf9f3] p-3.5 sm:p-4">
          <h3 className="font-mono text-[11px] font-black uppercase tracking-[0.1em] text-[#b3261e]">자동 계산 발견 ② · 최대 격차 배수</h3>
          {news.maxRatio && (
            <>
              <p className="mt-1.5 font-mono text-[26px] font-black leading-none text-stone-900">
                {ratioKo(news.maxRatio.ratio)}<span className="ml-1 text-[13px]">배</span>
              </p>
              <p className="mt-1 break-keep text-[11.5px] font-bold leading-snug text-stone-800">
                {news.maxRatio.categoryName}: AI 1위 {news.maxRatio.aiName}({news.maxRatio.aiViews.toLocaleString("ko-KR")}회) vs
                조회수 1위 {news.maxRatio.topName}({news.maxRatio.topViews.toLocaleString("ko-KR")}회)
              </p>
            </>
          )}
        </div>
        <div className="border border-stone-900/20 bg-[#fbf9f3] p-3.5 sm:p-4">
          <h3 className="font-mono text-[11px] font-black uppercase tracking-[0.1em] text-[#b3261e]">자동 계산 발견 ③ · 가장 큰 AI 거품</h3>
          {news.biggestBubble && (
            <>
              <p className="mt-1.5 font-mono text-[26px] font-black leading-none text-[color:var(--bubble)]">
                {formatGap(news.biggestBubble.gap)}
              </p>
              <p className="mt-1 break-keep text-[11.5px] font-bold leading-snug text-stone-800">
                {news.biggestBubble.name} ({news.biggestBubble.categoryName}) — AI {news.biggestBubble.aiRank}위인데 위키 30일{" "}
                {news.biggestBubble.totalViews.toLocaleString("ko-KR")}회·대중 {news.biggestBubble.publicRank}위
              </p>
            </>
          )}
        </div>
        <div className="border border-stone-900/20 bg-[#fbf9f3] p-3.5 sm:p-4">
          <h3 className="font-mono text-[11px] font-black uppercase tracking-[0.1em] text-[#1d4ed8]">자동 계산 발견 ④ · 가장 큰 보석</h3>
          {news.biggestGem && (
            <>
              <p className="mt-1.5 font-mono text-[26px] font-black leading-none text-[color:var(--gem)]">
                {formatGap(news.biggestGem.gap)}
              </p>
              <p className="mt-1 break-keep text-[11.5px] font-bold leading-snug text-stone-800">
                {news.biggestGem.name} ({news.biggestGem.categoryName}) — AI {news.biggestGem.aiRank}위인데 위키 30일{" "}
                {news.biggestGem.totalViews.toLocaleString("ko-KR")}회·대중 {news.biggestGem.publicRank}위
                {news.biggestGem.slug === news.viewsChampion?.slug ? ` · 전 업종 조회수 1위` : ""}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 md:grid-cols-2 md:gap-4">
        <CrossList title="가장 큰 AI 거품 TOP 3" tone="bubble" items={cross.bubbles} />
        <CrossList title="가장 아까운 보석 TOP 3" tone="gem" items={cross.gems} />
      </div>
    </section>
  );
}

/* ─────────────────────────── 빈/오류 안내 ─────────────────────────── */

export function EmptyBoard({ requestedKey }: { requestedKey?: string }) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <p className="font-mono text-[10px] font-black uppercase tracking-[0.14em] text-[color:var(--bubble)]">빈 결과 안내</p>
        <h1 className="display-serif mt-2 text-2xl font-black leading-tight sm:text-3xl">
          “{requestedKey}” 업종은 이번 주 판독표에 없습니다
        </h1>
        <p className="mt-3 break-keep text-sm leading-relaxed text-stone-600">
          이번 주에는 한국어 위키백과 문서가 잘 연결되는 8개 업종(트로트·K-Pop·K-드라마·한국 영화·산·등산로·암호화폐·기업·회사·순문학)만
          실측 대조합니다. 억지로 추정한 업종을 보여드리지 않습니다. 아래에서 업종을 다시 고르거나 첫 화면으로 돌아가 주세요.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/" className="inline-flex min-h-[44px] items-center bg-stone-900 px-4 text-sm font-bold text-stone-50">
            첫 화면으로
          </Link>
          <Link href="/?c=content-music-trot" className="inline-flex min-h-[44px] items-center border border-stone-900 px-4 text-sm font-bold">
            트로트 저울 보기
          </Link>
        </div>
        <p className="mt-8 text-[11px] leading-relaxed text-stone-500">
          오류가 계속되면 GenRank API 호출 한도(분당 30회·일 100회)에 걸렸을 수 있습니다. 약 1분 뒤 다시 시도해 주세요.
        </p>
      </main>
    </div>
  );
}

/* ─────────────────────────── 메인 보드 ─────────────────────────── */

export function BubbleBoardView({
  board,
  activeKey,
  cross,
  news,
  initialSlug,
}: {
  board: BubbleBoard;
  activeKey: string;
  cross: { bubbles: CrossItem[]; gems: CrossItem[]; asOf: string };
  news: NewsHeadline;
  initialSlug?: string | null;
}) {
  const week = board.week;
  const fallbackNote = board.wikiFallbackCount > 0;
  const nextWeek = nextMeasurementWeek(board.weekStart);
  const nextBasisDate = nextWeek?.basisDate ?? "";
  const dDay = nextBasisDate ? dDayLabel(nextBasisDate, kstTodayYmd()) : "";
  const wikiShort = `${board.wikiFrom.slice(5).replace("-", ".")}~${board.wikiTo.slice(5).replace("-", ".")}`;
  const receipt = buildReceiptBoardData(board);

  return (
    <div className="min-h-screen text-stone-900">
      <SiteHeader />
      <RevisitBar
        weekIso={week?.isoLabel ?? "측정 주차"}
        weekStart={board.weekStart}
        wikiShort={wikiShort}
        nextBasisDate={nextBasisDate}
        dDay={dDay}
      />

      <main className="mx-auto max-w-6xl px-4 pb-14 pt-2 sm:px-6 sm:pt-4">
        {/* 한 줄 정의 + 페르소나 */}
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-stone-900/20 pb-1.5">
          <div className="min-w-0">
            <p className="hidden font-mono text-[9.5px] font-black uppercase tracking-[0.14em] text-stone-500 sm:block">
              AI 거품 판독기 · 발행 전 10초 팩트 영수증
            </p>
            <h1 className="display-serif mt-0.5 text-[19px] font-black leading-[1.1] tracking-tight sm:text-[30px]">
              기사 발행 전 10초, AI가 미는 1위의 사람들 무게를 답니다
            </h1>
            <p className="mt-1 max-w-3xl break-keep text-[11.5px] leading-[1.4] text-stone-600 sm:text-[13.5px] sm:leading-snug">
              월요일 오전 콘텐츠 기획 전, 1인 마케터·에디터가 AI 6곳 추천(GenRank.com)을 한국어 위키백과 30일 실제 조회수와 실측
              저울에 달아 <strong className="font-bold text-stone-800">거품 경보</strong>와{" "}
              <strong className="font-bold text-stone-800">과소평가 보석</strong>을 판정합니다.
            </p>
          </div>
          <p className="hidden min-w-0 max-w-full font-mono text-[9.5px] leading-relaxed text-stone-500 sm:block sm:shrink-0 sm:text-right">
            <span className="block">
              측정 주차 <strong className="text-stone-800">{week?.isoLabel ?? "–"}</strong>
              {week ? ` (${week.basisDate} 기준)` : ""}
            </span>{" "}
            <span className="block">
              위키 조회 {board.wikiFrom} ~ {board.wikiTo}
            </span>
          </p>
        </div>

        <NewsFlash news={news} />

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 sm:mt-2.5">
          <h2 className="font-mono text-[9.5px] font-black uppercase tracking-[0.14em] text-stone-500 sm:text-[10px]">
            업종별 실측 저울 <span className="hidden font-sans text-[11px] font-bold tracking-normal text-stone-600 sm:inline">— 업종을 고르면 그 업종 전체가 저울에 올라갑니다</span>
          </h2>
          <p className="hidden font-mono text-[9.5px] text-stone-500 sm:block">
            {board.genrankLive ? "AI 순위 실시간(GenRank API v2)" : "AI 순위 스냅샷 폴백"} · 위키 실시간 {board.mappedCount - board.wikiFallbackCount}/{board.mappedCount}
          </p>
        </div>

        <CategoryTabs board={board} activeKey={activeKey} />

        {fallbackNote && (
          <p className="mt-1.5 font-mono text-[10px] leading-snug text-stone-500" role="status">
            ※ Wikimedia API가 일부 응답하지 않아 {board.wikiFallbackCount}개 항목은 {board.snapshotAsOf} 스냅샷 조회수로 표시합니다.
          </p>
        )}

        <ScaleReceipt key={receipt.categoryKey} data={receipt} initialSlug={initialSlug ?? null} nextBasisDate={nextBasisDate} />

        <SourceIndexDrawer board={board} nextBasisDate={nextBasisDate} />

        <CrossBoard news={news} cross={cross} />

        {/* 푸터 */}
        <footer className="mt-9 border-t border-stone-900/20 pt-4 text-[11px] leading-relaxed text-stone-500">
          <p className="break-keep">
            <strong className="text-stone-700">누가·언제:</strong> 주 1회 콘텐츠 캘린더를 짜는 1인 마케터·에디터가 월요일 오전 9시, 기사를
            발행하기 전 “AI가 1위라고 미는 게 정말 사람들도 찾는 걸까?”를 10초 만에 확인할 때 여는 판정 영수증.
          </p>
          <p className="mt-1.5 break-keep">
            <strong className="text-stone-700">실제 외부 데이터:</strong> AI 순위 — GenRank.com API v2{" "}
            <code className="font-mono text-[10px]">/categories/{board.category.key}/rankings</code> (언어 ko, 측정 주차{" "}
            {board.weekStart}); 대중 조회수 — Wikimedia Pageviews API{" "}
            <code className="font-mono text-[10px]">/metrics/pageviews/per-article/ko.wikipedia/all-access/user/…/daily</code> (
            {board.wikiFrom} ~ {board.wikiTo} 30일 합계, 봇 제외 user). GenRank 엔티티 요약은{" "}
            <code className="font-mono text-[10px]">/entities/{`{id}`}/overview</code>.
          </p>
          <p className="mt-1.5 break-keep">
            저울의 무게는 업종 내 순위(1위가 가장 무거움)이고, 기울기는 격차(대중 순위 − AI 순위)에 비례합니다. 뉴스 환산·오늘의
            뉴스감 1위·복붙용 리드문은 위 실측 응답으로 서버에서 자동 계산하며, 특정 항목을 하드코딩하지 않습니다. 조회수는 사람들의
            관심을 보여 주는 대리 지표(한국어 위키백과 문서 읽기)이며 실제 검색량과는 다를 수 있습니다. 위키 문서가 연결되지 않은
            항목은 집계에서 제외합니다. GenRank.com 데이터·화면 출처 표기.
          </p>
          <p className="mt-1.5 font-mono text-[10px] text-stone-400">
            상태 · AI 순위 {board.genrankLive ? "실시간(GenRank API v2)" : "스냅샷 폴백"} · 위키 조회수 실시간{" "}
            {board.mappedCount - board.wikiFallbackCount}/{board.mappedCount}
            {fallbackNote ? ` · 스냅샷 폴백 ${board.wikiFallbackCount}건(${board.snapshotAsOf})` : ""} · 생성 {board.generatedAt.slice(0, 16).replace("T", " ")}Z
          </p>
          <p className="mt-2 text-[10px] text-stone-400">
            이전 버전 실험실 주소: <Link href="/c/services-health-dental" className="underline underline-offset-2 hover:text-stone-700">/c/…</Link> 는 이 판독기로
            이어집니다 · 공유 카드: /bubble/{"{업종}"}/{"{항목}"} · 업종별 동적 OG: /api/og?layout=category
          </p>
        </footer>
      </main>
    </div>
  );
}
