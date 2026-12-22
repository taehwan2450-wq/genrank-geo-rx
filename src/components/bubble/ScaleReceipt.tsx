"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReceiptBoardData, ReceiptRow } from "@/lib/bubble";
import { ratioKo } from "@/lib/bubble-format";
import {
  WATCH_EVENT,
  buildCheckIcs,
  buildTitles,
  readWatch,
  watchKeyOf,
  writeWatch,
  type RowActionData,
} from "@/lib/watch";
import { BalanceScale } from "./BalanceScale";

/**
 * v11 「발행 전 10초 팩트 영수증」 — 인터랙티브 실측 저울 + 판정 영수증.
 * - 항목 칩을 누르면 저울이 스프링 이징으로 기울고 영수증·뉴스 환산·리드문이 즉시 바뀐다.
 * - 바로 할 일: ① 복붙용 기사 팩트체크 리드문 복사 ② 콘텐츠 제목 3안(복사)
 *   ③ 주목 저장(localStorage) ④ 다음 주 점검 .ics 다운로드
 */

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 아래 textarea 대체 경로 시도 */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function nf(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  return n.toLocaleString("ko-KR");
}

function gapText(g: number | null): string {
  if (g === null) return "–";
  if (g > 0) return `+${g}계단`;
  if (g < 0) return `−${Math.abs(g)}계단`;
  return "0계단";
}

function verdictOf(row: ReceiptRow): { stamp: string; sub: string; glyph: string } {
  if (row.verdict === "bubble") return { stamp: "거품 경보", sub: "AI 과대 추천", glyph: "!" };
  if (row.verdict === "gem") return { stamp: "과소평가 보석", sub: "AI가 놓친 진짜 인기", glyph: "◆" };
  if (row.verdict === "fair") return { stamp: "균형", sub: "격차 없음", glyph: "=" };
  return { stamp: "집계 제외", sub: "위키 문서 미연결", glyph: "–" };
}

function ratioText(r: number): string {
  return `${ratioKo(r)}배`;
}

function newsConversion(row: ReceiptRow, data: ReceiptBoardData): string {
  if (row.totalViews === null || row.publicRank === null) {
    return "한국어 위키백과에서 단일 문서를 확인할 수 없어 조회수 집계에서 제외했습니다.";
  }
  const globalPart = row.globalRank !== null ? ` · 전 업종 위키 연결 ${data.globalTotal}개 중 조회수 ${row.globalRank}위` : "";
  if (row.gap !== null && row.gap >= 2) {
    if (row.topName && row.topViews !== null && row.ratioToTop && row.ratioToTop > 1.05) {
      return `AI 1위인데 실제 조회수는 같은 분야 위키 1위 ${row.topName}(${nf(row.topViews)}회)의 1/${ratioKo(row.ratioToTop)} (${nf(row.totalViews)}회)${globalPart}`;
    }
    return `AI 1위인데 실제 위키 조회수는 ${nf(row.totalViews)}회${globalPart}`;
  }
  if (row.gap !== null && row.gap <= -2) {
    if (row.aiTopName && row.aiTopViews !== null && row.vsAiTop && row.vsAiTop > 1.05) {
      return `AI ${row.aiRank}위인데 실제 조회수는 AI 1위 ${row.aiTopName}(${nf(row.aiTopViews)}회)의 ${ratioText(row.vsAiTop)} (${nf(row.totalViews)}회)${globalPart}`;
    }
    return `AI ${row.aiRank}위인데 실제 위키 조회수는 ${nf(row.totalViews)}회${globalPart}`;
  }
  return `AI ${row.aiRank}위 · 대중 ${row.publicRank}위로 격차가 크지 않은 균형 항목${globalPart}`;
}

function ReceiptLine({ label, sub, value, strong }: { label: string; sub?: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline gap-1.5 py-[2px]">
      <span className="shrink-0 text-[11.5px] font-bold text-stone-700">
        {label}
        {sub && <span className="ml-1.5 font-mono text-[9.5px] font-medium text-stone-500">{sub}</span>}
      </span>
      <span aria-hidden="true" className="mx-0.5 min-w-2 flex-1 translate-y-[-3px] border-b border-dotted border-stone-900/30" />
      <span className={`shrink-0 font-mono tnum text-stone-900 ${strong ? "text-[15px] font-black" : "text-[13px] font-black"}`}>
        {value}
      </span>
    </div>
  );
}

const BTN =
  "inline-flex min-h-[38px] items-center gap-1 whitespace-nowrap border border-stone-900/45 bg-[#f2eee4] px-2.5 font-sans text-[11.5px] font-bold text-stone-800 transition hover:border-stone-900 hover:bg-stone-900 hover:text-stone-50 active:translate-y-px";
const BTN_PRIMARY =
  "inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap border border-stone-900 bg-stone-900 px-3 font-sans text-[11.5px] font-black text-stone-50 transition hover:bg-stone-700 active:translate-y-px";

export function ScaleReceipt({
  data,
  initialSlug,
  nextBasisDate,
}: {
  data: ReceiptBoardData;
  initialSlug?: string | null;
  nextBasisDate: string;
}) {
  const selectable = useMemo(() => data.rows.filter((r) => r.verdict !== "excluded"), [data.rows]);
  const firstSlug =
    (initialSlug && data.rows.some((r) => r.slug === initialSlug && r.verdict !== "excluded") ? initialSlug : null) ??
    data.defaultSlug ??
    selectable[0]?.slug ??
    data.rows[0]?.slug ??
    "";

  const [sel, setSel] = useState<string>(firstSlug);
  const [titlesOpen, setTitlesOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [icsDone, setIcsDone] = useState(false);

  const row = data.rows.find((r) => r.slug === sel) ?? data.rows[0];
  // 제목 3안의 비교 상대: 가장 큰 거품(격차 최대 +)과 가장 큰 보석(격차 최소 −)
  const bubbleName =
    [...data.rows]
      .filter((r) => r.verdict === "bubble")
      .sort((a, b) => (b.gap ?? 0) - (a.gap ?? 0) || a.aiRank - b.aiRank)[0]?.name ?? null;
  const gemName =
    [...data.rows]
      .filter((r) => r.verdict === "gem")
      .sort((a, b) => (a.gap ?? 0) - (b.gap ?? 0) || a.aiRank - b.aiRank)[0]?.name ?? null;
  const counterName = row.verdict === "bubble" ? gemName : bubbleName;

  const actionData: RowActionData = useMemo(
    () => ({
      categoryKey: data.categoryKey,
      categoryName: data.categoryName,
      slug: row.slug,
      name: row.name,
      aiRank: row.aiRank,
      publicRank: row.publicRank,
      gap: row.gap,
      totalViews: row.totalViews,
      weekIso: data.weekIso,
      weekStart: data.weekStart,
      sharePath: row.sharePath,
      counterName,
    }),
    [data.categoryKey, data.categoryName, data.weekIso, data.weekStart, row, counterName],
  );

  useEffect(() => {
    const sync = () => {
      const key = watchKeyOf(actionData);
      setSaved(readWatch().some((it) => watchKeyOf(it) === key));
    };
    sync();
    window.addEventListener(WATCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WATCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [actionData]);

  useEffect(() => {
    if (!copied && !icsDone) return;
    const t = window.setTimeout(() => {
      setCopied(null);
      setIcsDone(false);
    }, 2200);
    return () => window.clearTimeout(t);
  }, [copied, icsDone]);

  const titles = buildTitles(actionData);
  const v = verdictOf(row);
  const toneColor = row.verdict === "gem" ? "var(--gem)" : row.verdict === "bubble" ? "var(--bubble)" : "var(--stone-muted)";
  const toneSoft = row.verdict === "gem" ? "var(--gem-soft)" : row.verdict === "bubble" ? "var(--bubble-soft)" : "#efece3";
  const gap = row.gap ?? 0;

  function select(slug: string) {
    if (slug === sel) return;
    setSel(slug);
    setTitlesOpen(false);
    setLeadOpen(false);
    setCopied(null);
    setIcsDone(false);
    try {
      const url = `/?c=${encodeURIComponent(data.categoryKey)}&e=${encodeURIComponent(slug)}#scale`;
      window.history.replaceState(null, "", url);
    } catch {
      /* URL 갱신 실패해도 선택은 유지 */
    }
  }

  function toggleWatch() {
    const key = watchKeyOf(actionData);
    const list = readWatch();
    const i = list.findIndex((it) => watchKeyOf(it) === key);
    if (i >= 0) {
      list.splice(i, 1);
      writeWatch(list);
      setSaved(false);
      return;
    }
    const { counterName: _counter, ...rest } = actionData;
    void _counter;
    list.push({ ...rest, savedAt: new Date().toISOString() });
    writeWatch(list);
    setSaved(true);
  }

  async function copyLead() {
    const ok = await copyText(row.lead);
    if (ok) {
      setCopied("lead");
      setLeadOpen(true);
    }
  }

  async function copyOne(i: number) {
    const ok = await copyText(titles[i]);
    if (ok) setCopied(String(i));
  }

  async function copyAll() {
    const ok = await copyText(titles.map((t, i) => `${i + 1}. ${t}`).join("\n"));
    if (ok) setCopied("all");
  }

  function downloadIcs() {
    const ics = buildCheckIcs(actionData, nextBasisDate);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `genrank-next-check-${nextBasisDate}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    setIcsDone(true);
  }

  const verdictSentence =
    row.gap === null
      ? "이 항목은 한국어 위키 문서가 없어 조회수 집계에서 제외했습니다."
      : row.gap >= 2
        ? `AI 6곳은 ${row.aiRank}위로 꼽았지만, 사람들은 ${row.publicRank}위로 찾았습니다.`
        : row.gap <= -2
          ? `AI 6곳은 ${row.aiRank}위로 꼽았지만, 사람들은 ${row.publicRank}위로 찾았습니다.`
          : `AI ${row.aiRank}위 · 사람들 ${row.publicRank}위로 격차가 없는 항목입니다.`;

  return (
    <section id="scale" data-testid="scale-receipt" className="mt-2 scroll-mt-3 sm:mt-3.5">
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:gap-5">
        {/* ── 왼쪽: 실측 저울 ── */}
        <div
          data-testid="scale-panel"
          className="min-w-0 flex flex-col justify-between border border-stone-900/20 bg-[#fbf9f3] px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.14em] text-stone-500">
              실측 저울 <span className="font-sans text-[11px] font-bold tracking-normal text-stone-700">· AI 6곳 추천 무게 vs 사람들 위키 30일 무게</span>
            </h2>
            <span className="font-mono text-[9.5px] text-stone-500">
              <strong className="text-stone-800">{data.weekIso}</strong> · {data.categoryName}
            </span>
          </div>

          <div className="mx-auto mt-0.5 w-full max-w-[440px]">
            <BalanceScale row={row} />
          </div>

          <div className="hidden grid-cols-2 gap-2 border-t border-stone-900/10 pt-2 text-center font-mono sm:grid">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-stone-500">왼쪽 접시 · AI 6곳 추천</p>
              <p className="mt-0.5 text-[13px] font-black text-stone-900">
                {row.aiRank}위
                <span className="ml-1 font-sans text-[10px] font-bold text-stone-500">GenRank</span>
              </p>
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.08em] text-stone-500">오른쪽 접시 · 사람들 위키 30일</p>
              <p className="mt-0.5 text-[13px] font-black" style={{ color: toneColor }}>
                {nf(row.totalViews)}회
                <span className="ml-1 font-sans text-[10px] font-bold text-stone-500">
                  {row.publicRank !== null ? `대중 ${row.publicRank}위` : "집계 제외"}
                </span>
              </p>
            </div>
          </div>

          <p className="mt-2 border-t border-stone-900/10 pt-2 text-[11px] font-bold leading-snug text-stone-700" data-testid="scale-caption">
            {row.gap === null ? (
              <>이 항목은 위키 문서가 연결되지 않아 저울을 달 수 없습니다. AI 순위는 GenRank 실측값 그대로입니다.</>
            ) : gap === 0 ? (
              <>양쪽 접시 무게가 같습니다 — <span style={{ color: toneColor }}>0계단 · 균형</span></>
            ) : (
              <>
                {gap > 0 ? "AI 쪽이" : "사람들 쪽이"} <strong className="font-black" style={{ color: toneColor }}>{Math.abs(gap)}계단</strong> 더 무겁습니다 →{" "}
                <strong className="font-black" style={{ color: toneColor }}>{v.stamp}</strong>
                <span className="ml-1 font-mono text-[9.5px] font-bold text-stone-500">(접시 무게 = 업종 내 순위, 1위가 가장 무거움)</span>
              </>
            )}
          </p>

          {/* 저울에 올릴 항목 */}
          <div className="mt-2">
            <p className="font-mono text-[9.5px] font-black uppercase tracking-[0.1em] text-stone-500">
              다른 항목을 저울에 올리기 · {data.mappedCount}개 항목
            </p>
            <div
              role="group"
              aria-label="저울에 올릴 항목 선택"
              className="-mx-3 mt-1 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
            >
              {selectable.map((r) => {
                const active = r.slug === row.slug;
                const rc = r.verdict === "gem" ? "var(--gem)" : r.verdict === "bubble" ? "var(--bubble)" : "var(--stone-muted)";
                return (
                  <button
                    key={r.slug}
                    type="button"
                    data-testid={`chip-${r.slug}`}
                    aria-pressed={active}
                    onClick={() => select(r.slug)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border px-2.5 font-sans text-[11.5px] font-bold transition sm:min-h-[36px] ${
                      active
                        ? "border-stone-900 bg-stone-900 text-stone-50"
                        : "border-stone-900/25 bg-[#f2eee4] text-stone-700 hover:border-stone-900 hover:text-stone-900"
                    }`}
                  >
                    <span className="font-mono text-[9.5px] text-stone-400">{r.aiRank}</span>
                    <span>{r.name}</span>
                    <span className="font-mono text-[10px] font-black" style={{ color: active ? "#f5f5f4" : rc }}>
                      {r.gap === null ? "–" : r.gap > 0 ? `+${r.gap}` : r.gap < 0 ? `−${Math.abs(r.gap)}` : "0"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── 오른쪽: 발행 전 판정 영수증 ── */}
        <article
          data-testid="receipt-card"
          data-verdict={row.verdict}
          className="relative min-w-0 flex flex-col border border-stone-900/25 bg-[#fbf9f3] p-3 sm:p-4"
          style={{ boxShadow: "5px 5px 0 0 rgba(28,25,23,0.06)" }}
        >
          {/* 영수증 상단 띠 */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-b border-stone-900 pb-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-stone-500">
            <span className="text-stone-900">발행 전 판정 영수증 · NO. 0197</span>
            <span>
              {data.weekIso} · {data.categoryName} · #{String(row.aiRank).padStart(2, "0")}
            </span>
          </div>

          {/* 판정 대상 + 도장 */}
          <div className="mt-2 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[9.5px] font-black uppercase tracking-[0.14em] text-stone-500">판정 대상</p>
              <h2
                data-testid="receipt-name"
                className="display-serif mt-0.5 break-keep text-[32px] font-black leading-[1.02] tracking-tight text-stone-900 sm:text-[42px]"
              >
                {row.name}
              </h2>
              <p className="mt-1.5 break-keep text-[13px] font-bold leading-snug text-stone-800 sm:text-[15px]">
                {verdictSentence}
              </p>
            </div>
            <div
              data-testid="receipt-verdict"
              className="stamp shrink-0"
              style={{ color: toneColor, backgroundColor: toneSoft, borderColor: toneColor }}
              aria-label={`판정: ${v.stamp} (${v.sub})`}
            >
              <span className="stamp-glyph" aria-hidden="true">{v.glyph}</span>
              <span className="stamp-main">{v.stamp}</span>
              <span className="stamp-sub">{v.sub}</span>
            </div>
          </div>

          {/* 영수증 항목 */}
          <div className="mt-3 border-t border-dashed border-stone-900/40 pt-1.5">
            <ReceiptLine label="AI 6곳 추천 순위" sub={`GenRank ${data.weekIso}`} value={`${row.aiRank}위`} strong />
            <ReceiptLine
              label="한국어 위키 30일 조회수"
              sub={`${data.wikiFrom} ~ ${data.wikiTo}`}
              value={row.totalViews !== null ? `${nf(row.totalViews)}회` : "–"}
              strong
            />
            <ReceiptLine label="일평균 조회수" value={row.avgViews !== null ? `${nf(row.avgViews)}회` : "–"} />
            <ReceiptLine
              label={`대중 순위 (위키 연결 ${data.mappedCount}개 중)`}
              value={row.publicRank !== null ? `${row.publicRank}위` : "–"}
            />
            <div className="mt-1 flex items-baseline justify-between gap-2 border-t border-stone-900/15 pt-1">
              <span className="text-[12px] font-black text-stone-900">격차 (대중 순위 − AI 순위)</span>
              <span data-testid="receipt-gap" className="font-mono tnum text-[22px] font-black leading-none" style={{ color: toneColor }}>
                {gapText(row.gap)}
              </span>
            </div>
          </div>

          {/* 뉴스 환산 */}
          <div
            data-testid="receipt-news"
            className="mt-2 border-l-[3px] bg-[#f2eee4] px-2.5 py-1.5"
            style={{ borderColor: toneColor }}
          >
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.12em] text-stone-500">
              이 서비스가 아니면 모르는 한 줄 · 뉴스 환산
            </p>
            <p className="mt-0.5 break-keep text-[12.5px] font-bold leading-snug text-stone-900 sm:text-[13.5px]">
              {newsConversion(row, data)}
            </p>
          </div>

          {/* 근거 링크 */}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] font-bold leading-snug">
            <a
              href={row.genrankUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="receipt-genrank-link"
              className="inline-flex min-h-[26px] items-center break-all text-stone-800 underline decoration-stone-900/40 underline-offset-2 hover:decoration-stone-900"
            >
              GenRank 원문 · genrank.com/ko-kr/e/{row.slug} ↗
            </a>
            {row.wikiUrl && (
              <a
                href={row.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[26px] items-center break-all text-stone-800 underline decoration-stone-900/40 underline-offset-2 hover:decoration-stone-900"
              >
                위키백과 문서 ↗
              </a>
            )}
          </div>

          {/* 바로 할 일 */}
          <div className="mt-2 border-t border-stone-900/15 pt-1.5" data-testid={`receipt-actions-${row.slug}`}>
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.12em] text-stone-500">
              기사 발행 전 바로 할 일
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid={`receipt-lead-${row.slug}`}
                aria-expanded={leadOpen}
                onClick={copyLead}
                className={BTN_PRIMARY}
              >
                <span aria-hidden="true" className="font-mono text-[10px]">¶</span>
                <span>{copied === "lead" ? "✓ 리드문 복사됨" : "팩트체크 리드문 복사"}</span>
              </button>
              <button
                type="button"
                data-testid={`receipt-titles-${row.slug}`}
                aria-expanded={titlesOpen}
                onClick={() => setTitlesOpen((x) => !x)}
                className={BTN}
              >
                <span aria-hidden="true" className="font-mono text-[10px]">✎</span>
                <span>콘텐츠 제목 3안</span>
              </button>
              <button
                type="button"
                data-testid={`receipt-watch-${row.slug}`}
                aria-pressed={saved}
                onClick={toggleWatch}
                className={`${BTN} ${saved ? "border-[#c2410c] bg-[#c2410c] text-white hover:border-[#9a3412] hover:bg-[#9a3412]" : ""}`}
              >
                <span aria-hidden="true" className="font-mono text-[10px]">{saved ? "★" : "☆"}</span>
                <span>{saved ? "저장됨" : "주목 저장"}</span>
              </button>
              <button type="button" data-testid={`receipt-ics-${row.slug}`} onClick={downloadIcs} className={BTN}>
                <span aria-hidden="true" className="font-mono text-[10px]">.ics</span>
                <span>{icsDone ? "일정 받는 중" : "다음 주 점검 일정"}</span>
              </button>
            </div>

            {leadOpen && (
              <div
                data-testid={`receipt-lead-panel-${row.slug}`}
                className="mt-1.5 border border-stone-900/25 bg-[#f2eee4] p-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[9px] font-black uppercase tracking-[0.1em] text-stone-500">
                    복붙용 기사 팩트체크 리드문 · 실측 숫자로 자동 생성
                  </p>
                  <button
                    type="button"
                    data-testid={`receipt-copy-lead-${row.slug}`}
                    onClick={copyLead}
                    className="inline-flex min-h-[28px] shrink-0 items-center border border-stone-900 bg-stone-900 px-2 font-mono text-[10px] font-bold text-stone-50 hover:bg-stone-700"
                  >
                    {copied === "lead" ? "✓ 복사됨" : "복사"}
                  </button>
                </div>
                <p data-testid={`receipt-lead-text-${row.slug}`} className="mt-1 break-keep text-[11.5px] font-medium leading-relaxed text-stone-800">
                  {row.lead}
                </p>
              </div>
            )}

            {titlesOpen && (
              <div className="mt-1.5 border border-stone-900/25 bg-[#f2eee4] p-2" data-testid={`receipt-title-panel-${row.slug}`}>
                <p className="font-mono text-[9px] font-black uppercase tracking-[0.1em] text-stone-500">
                  실측 숫자로 만든 콘텐츠 제목 3안 · 제목을 눌러 복사
                </p>
                <ol className="mt-1.5 space-y-1.5">
                  {titles.map((t, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <button
                        type="button"
                        data-testid={`receipt-copy-title-${row.slug}-${i}`}
                        onClick={() => copyOne(i)}
                        aria-label={`제목 ${i + 1}안 복사`}
                        className="inline-flex min-h-[28px] shrink-0 items-center border border-stone-900 bg-stone-900 px-2 font-mono text-[10px] font-bold text-stone-50 hover:bg-stone-700"
                      >
                        {copied === String(i) ? "✓ 복사됨" : "복사"}
                      </button>
                      <p data-testid={`receipt-title-${row.slug}-${i}`} className="break-keep text-[11.5px] font-bold leading-snug text-stone-900">
                        {t}
                      </p>
                    </li>
                  ))}
                </ol>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <button
                    type="button"
                    data-testid={`receipt-copy-all-${row.slug}`}
                    onClick={copyAll}
                    className="inline-flex min-h-[30px] items-center border border-stone-900 px-2 font-sans text-[11px] font-bold text-stone-900 hover:bg-stone-900 hover:text-stone-50"
                  >
                    {copied === "all" ? "✓ 3안 모두 복사됨" : "3안 모두 복사"}
                  </button>
                  <span className="font-mono text-[9px] text-stone-500">
                    출처: GenRank {data.weekIso} × Wikimedia 위키 30일
                  </span>
                </div>
              </div>
            )}

            <p className="sr-only" aria-live="polite">
              {copied === "lead" ? "리드문이 복사되었습니다" : copied ? "복사됨" : icsDone ? "다음 주 점검 일정 파일을 받았습니다" : saved ? "주목 항목에 저장됨" : ""}
            </p>
          </div>

          {/* 영수증 하단 절취선 */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t border-dashed border-stone-900/40 pt-1.5 font-mono text-[9px] leading-snug text-stone-500">
            <span>
              출처 · GenRank.com API v2 {data.weekStart} 주간 · Wikimedia Pageviews API({data.wikiFrom}~{data.wikiTo}, 봇 제외 user)
            </span>
            <span>이 서비스는 GenRank 2027 참가번호 0197</span>
          </div>
        </article>
      </div>
    </section>
  );
}
