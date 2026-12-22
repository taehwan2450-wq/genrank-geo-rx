"use client";

import { useEffect, useState } from "react";
import {
  WATCH_EVENT,
  buildCheckIcs,
  buildTitles,
  readWatch,
  watchKeyOf,
  writeWatch,
  type RowActionData,
} from "@/lib/watch";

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

const BTN =
  "inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap border border-stone-900/45 bg-[#f2eee4] px-1.5 font-sans text-[10.5px] font-bold text-stone-800 transition hover:border-stone-900 hover:bg-stone-900 hover:text-stone-50 active:translate-y-px sm:px-2 sm:text-[11px]";
const BTN_PRIMARY =
  "inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap border border-stone-900 bg-stone-900 px-1.5 font-sans text-[10.5px] font-black text-stone-50 transition hover:bg-stone-700 active:translate-y-px sm:px-2 sm:text-[11px]";

/**
 * 「바로 할 일」 — 대조 카드 2장과 행 확장 상세에 붙는 실행 버튼.
 * 1) 팩트체크 리드문 복사(v12 · contrast 카드): 실측 숫자로 서버가 만든 복붙용 기사 리드문
 * 2) 콘텐츠 제목 3안 만들기: 실측 숫자·격차 기반 제목 3개 생성 + 원클릭 복사
 * 3) 주목 항목 저장: localStorage 추적함에 저장(상단 상태 바의 '추적 저장 N건'에 즉시 반영)
 * 4) 다음 주 점검(.ics): 2026-12-28 09:00 KST · 30분 전 알림 일정 파일 다운로드
 */
export function RowActions({
  data,
  variant,
  nextBasisDate,
  lead,
}: {
  data: RowActionData;
  variant: "card" | "detail";
  nextBasisDate: string;
  lead?: string | null;
}) {
  const [titlesOpen, setTitlesOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [icsDone, setIcsDone] = useState(false);

  useEffect(() => {
    const sync = () => {
      const key = watchKeyOf(data);
      setSaved(readWatch().some((it) => watchKeyOf(it) === key));
    };
    sync();
    window.addEventListener(WATCH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WATCH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [data]);

  useEffect(() => {
    if (!copied && !icsDone) return;
    const t = window.setTimeout(() => {
      setCopied(null);
      setIcsDone(false);
    }, 2200);
    return () => window.clearTimeout(t);
  }, [copied, icsDone]);

  const titles = buildTitles(data);

  function toggleWatch() {
    const key = watchKeyOf(data);
    const list = readWatch();
    const i = list.findIndex((it) => watchKeyOf(it) === key);
    if (i >= 0) {
      list.splice(i, 1);
      writeWatch(list);
      setSaved(false);
      return;
    }
    const { counterName: _counter, ...rest } = data;
    void _counter;
    list.push({ ...rest, savedAt: new Date().toISOString() });
    writeWatch(list);
    setSaved(true);
  }

  async function copyLead() {
    if (!lead) return;
    const ok = await copyText(lead);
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
    const ics = buildCheckIcs(data, nextBasisDate);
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

  return (
    <div className="mt-1.5" data-testid={`actions-${variant}-${data.slug}`}>
      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
        {lead && (
          <button
            type="button"
            data-testid={`${variant}-lead-${data.slug}`}
            aria-expanded={leadOpen}
            onClick={copyLead}
            className={BTN_PRIMARY}
          >
            <span aria-hidden="true" className="font-mono text-[10px]">¶</span>
            <span className="sm:hidden">{copied === "lead" ? "✓ 복사됨" : "리드문 복사"}</span>
            <span className="hidden sm:inline">{copied === "lead" ? "✓ 리드문 복사됨" : "팩트체크 리드문 복사"}</span>
          </button>
        )}
        <button
          type="button"
          data-testid={`${variant}-titles-${data.slug}`}
          aria-expanded={titlesOpen}
          onClick={() => setTitlesOpen((v) => !v)}
          className={BTN}
        >
          <span aria-hidden="true" className="font-mono text-[10px]">✎</span>
          <span className="sm:hidden">제목 3안</span>
          <span className="hidden sm:inline">콘텐츠 제목 3안 만들기</span>
        </button>
        <button
          type="button"
          data-testid={`${variant}-watch-${data.slug}`}
          aria-pressed={saved}
          onClick={toggleWatch}
          className={`${BTN} ${saved ? "border-[#c2410c] bg-[#c2410c] text-white hover:border-[#9a3412] hover:bg-[#9a3412]" : ""}`}
        >
          <span aria-hidden="true" className="font-mono text-[10px]">{saved ? "★" : "☆"}</span>
          <span>{saved ? "저장됨" : "주목 저장"}</span>
        </button>
        <button type="button" data-testid={`${variant}-ics-${data.slug}`} onClick={downloadIcs} className={BTN}>
          <span aria-hidden="true" className="font-mono text-[10px]">.ics</span>
          <span className="sm:hidden">{icsDone ? "받는 중" : "일정"}</span>
          <span className="hidden sm:inline">{icsDone ? "일정 받는 중" : "다음 주 점검 일정"}</span>
        </button>
      </div>

      {lead && leadOpen && (
        <div className="mt-1.5 border border-stone-900/25 bg-[#f2eee4] p-2" data-testid={`${variant}-lead-panel-${data.slug}`}>
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.1em] text-stone-500">
              복붙용 기사 팩트체크 리드문 · 실측 숫자로 자동 생성
            </p>
            <button
              type="button"
              data-testid={`${variant}-copy-lead-${data.slug}`}
              onClick={copyLead}
              className="inline-flex min-h-[28px] shrink-0 items-center border border-stone-900 bg-stone-900 px-2 font-mono text-[10px] font-bold text-stone-50 hover:bg-stone-700"
            >
              {copied === "lead" ? "✓ 복사됨" : "복사"}
            </button>
          </div>
          <p data-testid={`${variant}-lead-text-${data.slug}`} className="mt-1 break-keep text-[11.5px] font-medium leading-relaxed text-stone-800">
            {lead}
          </p>
        </div>
      )}

      {titlesOpen && (
        <div className="mt-1.5 border border-stone-900/25 bg-[#f2eee4] p-2" data-testid={`${variant}-title-panel-${data.slug}`}>
          <p className="font-mono text-[9px] font-black uppercase tracking-[0.1em] text-stone-500">
            실측 숫자로 만든 콘텐츠 제목 3안 · 제목을 눌러 복사
          </p>
          <ol className="mt-1.5 space-y-1.5">
            {titles.map((t, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <button
                  type="button"
                  data-testid={`${variant}-copy-title-${data.slug}-${i}`}
                  onClick={() => copyOne(i)}
                  aria-label={`제목 ${i + 1}안 복사`}
                  className="inline-flex min-h-[28px] shrink-0 items-center border border-stone-900 bg-stone-900 px-2 font-mono text-[10px] font-bold text-stone-50 hover:bg-stone-700"
                >
                  {copied === String(i) ? "✓ 복사됨" : "복사"}
                </button>
                <p data-testid={`${variant}-title-${data.slug}-${i}`} className="break-keep text-[11.5px] font-bold leading-snug text-stone-900">
                  {t}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
            <button
              type="button"
              data-testid={`${variant}-copy-all-${data.slug}`}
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
  );
}
