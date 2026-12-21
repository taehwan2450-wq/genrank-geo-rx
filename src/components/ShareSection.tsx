"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { genrankCategoryUrl, genrankSourcesUrl, genrankWeekUrl } from "@/lib/links";
import type { DiagnosisResponse } from "@/lib/types";
import { ArrowUpRightIcon, CheckIcon, LinkIcon, PrintIcon, ShareIcon } from "./Icons";
import { CopyButton, SectionHeading, cn } from "./ui";

const noopSubscribe = () => () => {};

export default function ShareSection({
  data,
  draft,
  reportText,
  weekLabel,
}: {
  data: DiagnosisResponse;
  draft?: string;
  reportText?: string;
  weekLabel?: string;
}) {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textToCopy = reportText ?? data.reportText;
  const draftIncluded = Boolean(draft && draft.trim().length > 0 && draft.length <= 1200);

  const shareUrl = useSyncExternalStore(
    noopSubscribe,
    () => {
      const url = new URL("/", window.location.origin);
      url.searchParams.set("category", data.category.key);
      url.searchParams.set("brand", data.brand.input);
      if (draft && draft.trim().length > 0 && draft.length <= 1200) {
        url.searchParams.set("draft", draft);
      }
      return url.toString();
    },
    () => "",
  );
  const canWebShare = useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2200);
  };

  const handleWebShare = async () => {
    try {
      await navigator.share({
        title: `GEO Patch Studio — ${data.category.name} · ${data.brand.name} AI 인용 패치 리포트`,
        text: `${data.brand.name}의 ${data.category.name} AI 인용 적합도·패치 리포트 (출처: GenRank.com)`,
        url: shareUrl || window.location.href,
      });
      showToast("공유 창을 열었습니다.");
    } catch {
      // 사용자가 공유를 취소한 경우는 조용히 무시한다.
    }
  };

  return (
    <section id="section-4" className="scroll-mt-24 space-y-5">
      <SectionHeading
        number="05"
        title="패치 리포트 복사 · 공유"
        subtitle="적합도 채점·누락 질문 갭·JSON-LD·Before→After 원고·전/후 시뮬레이션까지 담은 전체 리포트를 텍스트로 복사하거나, 같은 초안으로 채점을 다시 여는 링크를 공유하세요."
      />

      <div className="print-break-inside-avoid card overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-5">
          <div className="border-b border-slate-100 p-5 lg:col-span-3 lg:border-b-0 lg:border-r">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">AI 인용 패치 리포트 미리보기 (텍스트)</h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  적합도 채점 · 누락 질문 갭 · 출처 유형 구조 · JSON-LD · Before→After 원고 · 전/후 시뮬레이션 · 측정 주차 {weekLabel ?? data.meta.weekStart} · 출처: GenRank.com
                </p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2">
                <CopyButton
                  text={textToCopy}
                  label="패치 리포트 전체 복사"
                  copiedLabel="리포트 복사됨"
                  variant="dark"
                  className="px-4 py-2 text-xs"
                  onCopied={(ok) => showToast(ok ? "AI 인용 패치 리포트를 클립보드에 복사했습니다." : "복사에 실패했습니다. 미리보기에서 직접 선택해 복사해 주세요.")}
                />
              </div>
            </div>
            <pre className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50 p-4 font-mono text-[11px] leading-relaxed text-slate-600">
              {textToCopy}
            </pre>
          </div>

          <div className="flex flex-col gap-3 p-5 lg:col-span-2">
            <h3 className="text-sm font-extrabold text-slate-900">공유하기</h3>

            <div className="no-print space-y-2.5">
              <CopyButton
                text={shareUrl || `https://www.genrank.com`}
                label="진단 링크 복사"
                copiedLabel="링크 복사됨"
                iconOnly={false}
                className="h-11 w-full justify-center rounded-xl border-slate-200 bg-white px-4 text-sm"
                onCopied={(ok) =>
                  showToast(ok ? "진단 링크를 복사했습니다. 링크를 연 사람에게 같은 진단이 열립니다." : "링크 복사에 실패했습니다.")
                }
              />
              {canWebShare && (
                <button
                  type="button"
                  onClick={() => void handleWebShare()}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-extrabold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-800"
                >
                  <ShareIcon className="h-4 w-4" /> 공유하기
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
              >
                <PrintIcon className="h-4 w-4" /> 인쇄 · PDF로 저장
              </button>
            </div>

            <div className="rounded-2xl border border-orange-100 bg-orange-50/60 p-4">
              <p className="text-[11px] font-extrabold text-orange-700">공유 링크 안내</p>
              <p className="mt-1 break-all text-[11px] leading-relaxed text-slate-500">
                {shareUrl || "링크를 준비하는 중…"}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                링크에는 업종 키·브랜드명과, {draftIncluded ? "발행 전 초안(1,200자 이하일 때만)" : "초안 대신 저장된 진단 정보만(초안이 1,200자를 넘으면 링크에서 빠집니다)"}이 담깁니다. API 키나 내부 데이터는 포함되지 않으며, 링크를 열면 같은 데이터로 패치를 다시 계산합니다.
              </p>
            </div>

            <a
              href={genrankCategoryUrl(data.category.key)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-orange-300 hover:text-orange-700"
            >
              GenRank.com “{data.category.name}” 업종 페이지 보기 <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </a>
            {genrankWeekUrl(data.meta.weekStart, data.category.key) && (
              <a
                href={genrankWeekUrl(data.meta.weekStart, data.category.key) ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-orange-300 hover:text-orange-700"
              >
                이 측정 주차({weekLabel ?? data.meta.weekStart}) 에디션 보기 <ArrowUpRightIcon className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={genrankSourcesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-orange-300 hover:text-orange-700"
            >
              GenRank.com 전체 AI 인용 출처 순위 <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5">
            <LinkIcon className="h-3.5 w-3.5 text-slate-400" />
            데이터 출처:{" "}
            <a
              href={data.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-extrabold text-slate-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-700"
            >
              출처: GenRank.com
            </a>
            <span className="text-slate-300">·</span>
            {data.source.note}
          </p>
          <a
            href={data.source.apiDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline-offset-2 hover:text-orange-700 hover:underline"
          >
            GenRank API v2 문서 ↗
          </a>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-2xl",
          )}
        >
          <CheckIcon className="h-3.5 w-3.5 text-emerald-300" />
          {toast}
        </div>
      )}
    </section>
  );
}
