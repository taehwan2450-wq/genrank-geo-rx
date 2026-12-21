"use client";

import { useState } from "react";
import { genrankWeekUrl } from "@/lib/links";
import type { PatchApiResponse } from "@/lib/types";
import { ArrowUpRightIcon, CheckIcon, FileTextIcon } from "./Icons";
import { CopyButton, cn } from "./ui";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function icsDate(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function buildChecklist(data: PatchApiResponse): string {
  const { diagnosis, patch } = data;
  const missing = patch.questionCoverage.missing;
  const failedSignals = patch.signals.filter((s) => !s.passed);
  const week = patch.week?.short ?? diagnosis.meta.weekStart;
  const lines: string[] = [
    `# GEO 발행 체크리스트 — ${diagnosis.brand.name} (${diagnosis.category.name})`,
    "",
    `- 측정 주차: ${week} (${patch.week?.basisDate ?? diagnosis.meta.weekStart} 기준) · 출처: GenRank.com`,
    `- 초안 AI 인용 적합도: ${patch.score.total}점 ${patch.score.grade}등급 → 패치 후 예상 ${patch.simulation.after.total}점 ${patch.simulation.after.grade}등급 (+${patch.simulation.gain}점)`,
    `- 생성 시각: ${new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}`,
    "",
    "## 지금 바로 할 일 (발행 전 3분)",
    `- [ ] 01. 홈페이지 <head>에 아래 JSON-LD(${patch.jsonLd.schemaType} + FAQPage ${patch.jsonLd.faqCount}문항)를 붙여넣는다.`,
    `- [ ] 02. 네이버 블로그·티스토리에는 구조화 원고 패치본(Before → After)을 붙여넣어 발행한다.`,
    `- [ ] 03. 누락 질문 ${missing.length}개를 FAQ 소제목으로 넣는다.`,
    ...missing.slice(0, 8).map((q) => `    - [ ] “${q.text}” — 빠진 키워드: ${q.missing.join(", ") || "질문 문장 그대로"}`),
    `- [ ] 04. 초안 구조 신호 중 빠진 항목을 채운다. (${failedSignals.length}개)`,
    ...failedSignals.map((s) => `    - [ ] ${s.label}: ${s.hint} (${s.detail})`),
    `- [ ] 05. 발행 후 다음 주 월요일(GEO 재검사)에 이 브랜드로 다시 채점한다.`,
    "",
    "## JSON-LD (<head>에 붙여넣기)",
    "```html",
    patch.jsonLd.code,
    "```",
    "",
    "## 구조화 원고 패치 (After)",
    "```text",
    patch.manuscript.after,
    "```",
    "",
    "## 근거",
    `- GenRank 측정 주차 ${week} · 방법론 v${diagnosis.meta.methodologyVersion}`,
    `- 업종 페이지: ${diagnosis.category.url}`,
    `- 질문·인용 출처 데이터: GenRank.com 공개 API v2 (한국어 인덱스)`,
    "",
  ];
  return lines.join("\n");
}

function buildRecheckIcs(data: PatchApiResponse, shareUrlBase: string): string {
  const { diagnosis } = data;
  // Asia/Seoul 기준 다음 주 월요일 09:00 (30분) — GenRank 주간 측정이 일요일에 갱신되므로 월요일 아침에 재검사
  const nowKst = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
  const day = nowKst.getDay(); // 0=일
  const addDays = ((8 - day) % 7) || 7;
  const start = new Date(nowKst.getFullYear(), nowKst.getMonth(), nowKst.getDate() + addDays, 9, 0, 0);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const uid = `geopatch-recheck-${diagnosis.category.key}-${start.getTime()}@genrank-geo-rx.vercel.app`;
  const url = `${shareUrlBase}/?category=${encodeURIComponent(diagnosis.category.key)}&brand=${encodeURIComponent(diagnosis.brand.input)}`;
  const desc = [
    "GEO Patch Studio 주간 재검사",
    `${diagnosis.category.name} · ${diagnosis.brand.name}`,
    `지난 진단: ${data.patch.score.total}점(${data.patch.score.grade}) → 패치 후 예상 ${data.patch.simulation.after.total}점`,
    "GenRank 주간 측정이 갱신되면 같은 초안을 다시 채점해 순위·질문·인용 변화를 확인하세요.",
    `재검사 링크: ${url}`,
  ].join("\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GEO Patch Studio//GenRank Contest 0197//KO",
    "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Seoul",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0900",
    "TZOFFSETTO:+0900",
    "TZNAME:KST",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Seoul:${icsDate(start)}`,
    `DTEND;TZID=Asia/Seoul:${icsDate(end)}`,
    `SUMMARY:GEO 재검사 — ${diagnosis.brand.name} (${diagnosis.category.name})`,
    `DESCRIPTION:${desc}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:GEO Patch Studio 주간 재검사",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/**
 * 결과 최상단의 "지금 바로 할 일" 바.
 * - JSON-LD 복사 / 원고 패치 복사 / 체크리스트 .md 다운로드 / 다음 주 재검사 .ics 캘린더 저장
 */
export default function ActionBar({ data }: { data: PatchApiResponse }) {
  const { diagnosis, patch } = data;
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});

  const mark = (key: string, message: string) => {
    setDone((prev) => ({ ...prev, [key]: true }));
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleChecklist = () => {
    const safeBrand = diagnosis.brand.name.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 30);
    downloadTextFile(`GEO-체크리스트-${safeBrand}.md`, buildChecklist(data), "text/markdown");
    mark("checklist", "GEO 발행 체크리스트(.md)를 내려받았습니다.");
  };

  const handleIcs = () => {
    const base = typeof window !== "undefined" ? window.location.origin : "https://genrank-geo-rx.vercel.app";
    const safeBrand = diagnosis.brand.name.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 30);
    downloadTextFile(`GEO-재검사-일정-${safeBrand}.ics`, buildRecheckIcs(data, base), "text/calendar");
    mark("ics", "다음 주 월요일 재검사 일정(.ics)을 내려받았습니다.");
  };

  const weekUrl = genrankWeekUrl(diagnosis.meta.weekStart, diagnosis.category.key);

  return (
    <section id="action-bar" aria-labelledby="action-bar-title" className="scroll-mt-24">
      <div className="border border-stone-900 bg-[#fbf9f3]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-900 bg-stone-900 px-4 py-2.5 text-stone-50 sm:px-5">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300">지금 바로 할 일 · Next actions</p>
            <h2 id="action-bar-title" className="display-serif mt-0.5 text-base font-black tracking-tight sm:text-lg">
              복사해서 발행하고, 다음 주 월요일에 다시 채점하세요
            </h2>
          </div>
          <p className="font-mono text-[10px] font-semibold text-stone-300">
            측정 주차 {patch.week?.short ?? diagnosis.meta.weekStart} · 출처: GenRank.com
          </p>
        </div>

        <div className="grid gap-0 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border-b border-stone-200 px-4 py-3 sm:border-b-0 sm:border-r sm:border-stone-200">
            <p className="font-mono text-[10px] font-bold text-orange-700">01 · 홈페이지</p>
            <p className="mt-0.5 text-xs font-extrabold text-stone-900">JSON-LD를 &lt;head&gt;에 붙여넣기</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-stone-600">
              {patch.jsonLd.schemaType} + FAQPage {patch.jsonLd.faqCount}문항 · {patch.jsonLd.code.split("\n").length}줄
            </p>
            <CopyButton
              text={patch.jsonLd.code}
              label="JSON-LD 코드 복사"
              copiedLabel="JSON-LD 복사됨"
              variant="dark"
              className="mt-2 w-full justify-center px-3 py-2 text-[11px]"
              onCopied={(ok) => mark("jsonld", ok ? "JSON-LD 코드를 복사했습니다. 홈페이지 <head>에 붙여넣으세요." : "복사에 실패했습니다. 03 패치 영역에서 직접 선택해 복사해 주세요.")}
            />
          </div>

          <div className="border-b border-stone-200 px-4 py-3 sm:border-b-0 sm:border-r lg:border-r lg:border-stone-200">
            <p className="font-mono text-[10px] font-bold text-orange-700">02 · 블로그·홈페이지 원고</p>
            <p className="mt-0.5 text-xs font-extrabold text-stone-900">구조화 원고 패치 복사</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-stone-600">
              네이버 블로그·티스토리용 Before→After · {patch.manuscript.after.length.toLocaleString("ko-KR")}자 · 누락 질문 {patch.questionCoverage.missing.length}개 FAQ
            </p>
            <CopyButton
              text={patch.manuscript.after}
              label="원고 패치 복사"
              copiedLabel="원고 복사됨"
              variant="dark"
              className="mt-2 w-full justify-center px-3 py-2 text-[11px]"
              onCopied={(ok) => mark("manuscript", ok ? "원고 패치본을 복사했습니다. 블로그·홈페이지에 붙여넣어 발행하세요." : "복사에 실패했습니다. 03 패치 영역에서 직접 선택해 복사해 주세요.")}
            />
          </div>

          <div className="border-b border-stone-200 px-4 py-3 sm:border-b-0 sm:border-r">
            <p className="font-mono text-[10px] font-bold text-orange-700">03 · 발행 체크리스트</p>
            <p className="mt-0.5 text-xs font-extrabold text-stone-900">체크리스트 파일 내려받기</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-stone-600">
              누락 질문·빠진 키워드·구조 신호·JSON-LD·원고를 한 장의 .md로 저장
            </p>
            <button
              type="button"
              onClick={handleChecklist}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-900 bg-white px-3 py-2 text-[11px] font-bold text-stone-900 transition hover:bg-stone-100"
            >
              {done.checklist ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <FileTextIcon className="h-3.5 w-3.5" />}
              체크리스트 .md 다운로드
            </button>
          </div>

          <div className="px-4 py-3">
            <p className="font-mono text-[10px] font-bold text-orange-700">04 · 재검사 예약</p>
            <p className="mt-0.5 text-xs font-extrabold text-stone-900">다음 주 월요일 재검사 캘린더 저장</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-stone-600">
              GenRank 주간 측정이 갱신되는 일요일 다음 월요일 09:00 · 이 브랜드·업종으로 다시 채점
            </p>
            <button
              type="button"
              onClick={handleIcs}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-900 bg-white px-3 py-2 text-[11px] font-bold text-stone-900 transition hover:bg-stone-100"
            >
              {done.ics ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <span aria-hidden className="font-mono text-[10px] font-black">ICS</span>}
              재검사 일정 .ics 저장
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-4 py-2 sm:px-5">
          <p className="text-[10.5px] leading-relaxed text-stone-500">
            이 결과는 이 브라우저에 <b className="text-stone-800">내 진단 기록</b>으로 자동 저장됩니다(서버 전송 없음). 새 측정 주차가 나오면 첫 화면에서 다시 채점하도록 알려 드립니다.
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px]">
            <a
              href={diagnosis.category.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
            >
              이 데이터의 GenRank 업종 페이지 <ArrowUpRightIcon className="h-2.5 w-2.5" />
            </a>
            {weekUrl && (
              <a
                href={weekUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
              >
                측정 주차 에디션 <ArrowUpRightIcon className="h-2.5 w-2.5" />
              </a>
            )}
          </div>
        </div>

        {notice && (
          <p role="status" className={cn("border-t border-orange-200 bg-orange-50 px-4 py-2 text-[11px] font-bold text-orange-900 sm:px-5")}>
            {notice}
          </p>
        )}
      </div>
    </section>
  );
}
