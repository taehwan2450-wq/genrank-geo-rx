"use client";

import { useMemo, useState } from "react";
import type { ExampleFacts } from "@/lib/examples";
import { fmtPct } from "@/lib/labels";
import { buildLabState, type HijackBlockId, type LabState } from "@/lib/lab";
import { buildPatchStudio } from "@/lib/patch";
import type { DiagnosisResponse } from "@/lib/types";
import { ArrowUpRightIcon, CheckIcon, FileTextIcon } from "./Icons";
import { CopyButton, cn, copyTextToClipboard } from "./ui";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function icsLocal(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
}

function downloadText(filename: string, content: string, mime: string) {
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

function buildChallengeChecklist(diagnosis: DiagnosisResponse, lab: LabState, enabled: HijackBlockId[]): string {
  const week = lab.livePatch.week?.short ?? diagnosis.meta.weekStart;
  const blocks = lab.blocks.filter((b) => enabled.includes(b.id));
  return [
    `# 1문장 쟁탈 체크리스트 — ${diagnosis.brand.name} (${diagnosis.category.name})`,
    "",
    `- 측정 주차: ${week} · 출처: GenRank.com`,
    `- 지금 원고 인용 적합도: ${lab.baseScore}점 → ${lab.liveScore}점 (+${lab.gain}점)`,
    `- 질문 커버: ${lab.baseCovered}/${lab.questionTotal} → ${lab.liveCovered}/${lab.questionTotal} · 출처 유형 적합도 ${lab.liveFit}%`,
    `- 대상 질문: ${lab.target ? `“${lab.target.text}” (${lab.target.href})` : "–"}`,
    lab.answerSentence ? `- 인용 후보 문장: “${lab.answerSentence}”` : "- 인용 후보 문장: 아직 없음",
    `- 켠 인용 쟁탈 블록: ${blocks.length > 0 ? blocks.map((b) => `${b.no} ${b.title}`).join(" / ") : "없음"}`,
    "",
    "## 지금 바로 할 일",
    "- [ ] 홈페이지 <head>에 아래 JSON-LD(FAQPage " + lab.faqCount + "문항)를 붙여넣는다.",
    "- [ ] 켠 블록이 들어간 원고를 네이버 블로그·홈페이지에 발행한다.",
    "- [ ] 다음 주 월요일(GenRank 측정 갱신)에 같은 원고를 다시 채점한다.",
    "",
    "## JSON-LD (<head>에 붙여넣기)",
    "```html",
    lab.livePatch.jsonLd.code,
    "```",
    "",
    "## 지금 원고 (실험실 반영본)",
    "```text",
    lab.currentDraft,
    "```",
    "",
  ].join("\n");
}

function buildChallengeIcs(diagnosis: DiagnosisResponse, lab: LabState, shareUrl: string): string {
  const nowKst = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
  const day = nowKst.getDay();
  const addDays = ((8 - day) % 7) || 7;
  const start = new Date(nowKst.getFullYear(), nowKst.getMonth(), nowKst.getDate() + addDays, 9, 0, 0);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const uid = `geopatch-challenge-${diagnosis.category.key}-${start.getTime()}@genrank-geo-rx.vercel.app`;
  const desc = [
    "GEO Patch Studio 주간 재검사",
    `${diagnosis.category.name} · ${diagnosis.brand.name}`,
    `실험실 점수: ${lab.baseScore}점 → ${lab.liveScore}점 · 질문 커버 ${lab.liveCovered}/${lab.questionTotal}`,
    `재검사 링크: ${shareUrl}`,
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
    `DTSTART;TZID=Asia/Seoul:${icsLocal(start)}`,
    `DTEND;TZID=Asia/Seoul:${icsLocal(end)}`,
    `SUMMARY:GEO 재검사 — ${diagnosis.brand.name} (${diagnosis.category.name})`,
    `DESCRIPTION:${desc}`,
    `URL:${shareUrl}`,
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
 * AI 인용 쟁탈 실험실 (v7) — 이 서비스의 대표 인터랙션.
 * 왼쪽: 내 초안(직접 편집) + GenRank 실제 질문/인용 유형에서 뽑은 "인용 쟁탈 블록" 5개 토글.
 * 오른쪽: 2026-52주 GenRank 실측으로 계산한 "AI 답변 인용 프리뷰" — 점수·질문 커버·인용 문장·
 *         1위 경쟁사가 비어 있는 질문에서의 채널별 언급 기록·실제 AI 답변 6개의 인용 도메인.
 * 모든 숫자는 같은 채점 엔진(buildPatchStudio)을 클라이언트에서 다시 돌려 즉시 갱신한다.
 */
export default function CitationLab({
  diagnosis,
  initialDraft,
  facts,
  weekLabel,
  anchor = "hijack-lab",
  heading = "문장을 켜고 끄면, AI 답변의 인용 자리가 바뀝니다",
  preferredSlug,
}: {
  diagnosis: DiagnosisResponse;
  initialDraft: string;
  facts?: ExampleFacts;
  weekLabel?: string;
  anchor?: string | null;
  heading?: string;
  /** v8: 퀴즈의 "이 질문의 내 1문장 패치 도전"에서 고정한 대상 질문 slug */
  preferredSlug?: string | null;
}) {
  const [baseDraft, setBaseDraft] = useState(initialDraft);
  const [enabled, setEnabled] = useState<HijackBlockId[]>([]);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [exportDone, setExportDone] = useState<Record<string, boolean>>({});

  const basePatch = useMemo(
    () => buildPatchStudio(diagnosis, baseDraft.trim() || diagnosis.brand.name, facts),
    [diagnosis, baseDraft, facts],
  );
  const lab: LabState = useMemo(
    () => buildLabState(diagnosis, baseDraft, enabled, facts, basePatch, preferredSlug),
    [diagnosis, baseDraft, enabled, facts, basePatch, preferredSlug],
  );

  const week = weekLabel ?? lab.livePatch.week?.isoLabel ?? diagnosis.meta.weekStart;
  const competitor = diagnosis.competitor ?? null;
  const target = lab.target;
  const compQ = target?.competitor ?? null;
  const measuredChannels = compQ ? compQ.channels.filter((c) => c.trials > 0) : [];
  const targetMissingKeywords = useMemo(() => {
    const item = basePatch.questionCoverage.items.find((q) => q.slug === target?.slug);
    return item && !item.covered ? item.missing : [];
  }, [basePatch, target]);

  const toggle = (id: HijackBlockId) => {
    setEnabled((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const reset = () => {
    setBaseDraft(initialDraft);
    setEnabled([]);
  };
  const allOn = lab.blocks.length > 0 && lab.blocks.every((b) => enabled.includes(b.id));
  const setAll = (on: boolean) => setEnabled(on && lab.blocks ? lab.blocks.map((b) => b.id) : []);

  const coveragePct = lab.questionTotal > 0 ? Math.round((lab.liveCovered / lab.questionTotal) * 100) : 0;

  const buildShareUrl = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://genrank-geo-rx.vercel.app";
    const url = new URL(`${origin}/`);
    url.searchParams.set("category", diagnosis.category.key);
    url.searchParams.set("brand", diagnosis.brand.input || diagnosis.brand.name);
    if (lab.currentDraft.length <= 1200) url.searchParams.set("draft", lab.currentDraft);
    return url.toString();
  };
  const flash = (message: string) => {
    setExportNotice(message);
    window.setTimeout(() => setExportNotice(null), 2600);
  };
  const handleLabChecklist = () => {
    const safe = diagnosis.brand.name.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 30);
    downloadText(`GEO-1문장-쟁탈-체크리스트-${safe}.md`, buildChallengeChecklist(diagnosis, lab, enabled), "text/markdown");
    setExportDone((prev) => ({ ...prev, md: true }));
    flash("1문장 쟁탈 체크리스트(.md)를 내려받았습니다.");
  };
  const handleLabIcs = () => {
    const safe = diagnosis.brand.name.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 30);
    downloadText(`GEO-1문장-쟁탈-일정-${safe}.ics`, buildChallengeIcs(diagnosis, lab, buildShareUrl()), "text/calendar");
    setExportDone((prev) => ({ ...prev, ics: true }));
    flash("다음 주 월요일 재검사 일정(.ics)을 내려받았습니다.");
  };
  const handleShare = async () => {
    const ok = await copyTextToClipboard(buildShareUrl());
    if (ok) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
      flash("지금 원고와 점수가 담긴 공유 링크를 복사했습니다.");
    } else {
      flash("공유 링크 복사에 실패했습니다. 주소창의 URL을 복사해 주세요.");
    }
  };

  return (
    <section id={anchor ?? undefined} aria-labelledby="lab-title" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">
            AI 인용 쟁탈 실험실 · Citation Hijack Lab · GenRank {week} 실측
          </p>
          <h2 id="lab-title" className="display-serif mt-1 break-keep text-2xl font-black leading-tight tracking-tight text-stone-950 sm:text-3xl">
            {heading}
          </h2>
        </div>
        <p className="max-w-md break-keep text-[11px] font-semibold leading-relaxed text-stone-600">
          왼쪽에서 블록을 켜면 같은 채점 엔진이 그 자리에서 다시 계산해 <b className="text-stone-900">점수·질문 커버·인용 문장</b>이 바로 바뀝니다.
          실제 AI 답변을 지어내지 않고, GenRank가 수집한 질문·인용 출처·언급 기록에 내 초안을 대조합니다.
        </p>
      </div>

      <div className="mt-3 grid gap-0 border border-stone-900 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
        {/* ① 편집기 + 인용 쟁탈 블록 */}
        <div className="min-w-0 bg-[#fbf9f3]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-900 bg-stone-900 px-3.5 py-2 text-stone-50">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-300">① 인용 쟁탈 편집기</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold text-stone-400">
                {lab.currentDraft.length.toLocaleString("ko-KR")}자 · {diagnosis.brand.name} · {diagnosis.category.name}
              </span>
              <button
                type="button"
                onClick={enabled.length > 0 ? () => setEnabled([]) : () => setAll(true)}
                className="rounded border border-stone-600 px-2 py-0.5 text-[10px] font-bold text-stone-100 transition hover:border-orange-400 hover:text-orange-200"
              >
                {allOn ? "모두 끄기" : "모두 켜기"}
              </button>
              <button
                type="button"
                onClick={reset}
                className="rounded border border-stone-600 px-2 py-0.5 text-[10px] font-bold text-stone-300 transition hover:border-orange-400 hover:text-orange-200"
              >
                초기화
              </button>
            </div>
          </div>

          <div className="px-3.5 py-3">
            <label htmlFor="lab-draft" className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
              내 초안 <span className="font-sans font-semibold normal-case tracking-normal text-stone-400">— 문장을 직접 고쳐도 오른쪽 계산이 바로 따라 바뀝니다</span>
            </label>
            <textarea
              id="lab-draft"
              value={baseDraft}
              onChange={(event) => setBaseDraft(event.target.value.slice(0, 3000))}
              rows={6}
              className="mt-1.5 w-full resize-y rounded-md border border-stone-400 bg-white px-3 py-2.5 text-[13px] leading-relaxed text-stone-800 focus:border-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />

            <div className="mt-3.5 flex items-baseline justify-between gap-2 border-t border-stone-300 pt-3">
              <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-stone-600">
                인용 쟁탈 블록 — 켜고 끄기 ({enabled.length}/{lab.blocks.length})
              </h3>
              <span className="font-mono text-[10px] font-semibold text-stone-500">
                {lab.baseScore}점 → 지금 <b className="text-stone-900">{lab.liveScore}점</b>
              </span>
            </div>

            <ol className="mt-2 divide-y divide-stone-300 border-y border-stone-300">
              {lab.blocks.map((block) => {
                const on = enabled.includes(block.id);
                const solo = lab.soloGains[block.id] ?? 0;
                return (
                  <li key={block.id} className={cn("py-2.5 transition-colors", on && "bg-orange-50/60")}>
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-label={`${block.no} ${block.title} ${on ? "끄기" : "켜기"}`}
                        onClick={() => toggle(block.id)}
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border-2 font-mono text-[10px] font-black transition",
                          on ? "border-orange-700 bg-orange-700 text-white" : "border-stone-500 bg-white text-stone-400 hover:border-orange-700",
                        )}
                      >
                        {on ? <CheckIcon className="h-3.5 w-3.5" /> : block.no}
                      </button>
                      <div className="min-w-0 flex-1">
                        <button type="button" onClick={() => toggle(block.id)} className="block w-full text-left">
                          <span className="flex flex-wrap items-baseline gap-x-2">
                            <span className={cn("break-keep text-[13px] font-extrabold leading-snug", on ? "text-orange-900" : "text-stone-900")}>
                              {block.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-bold text-orange-800">
                              {on ? "반영됨" : `혼자 켜면 +${solo}점`}
                            </span>
                          </span>
                          <span className="mt-0.5 block break-keep text-[11px] leading-relaxed text-stone-600">{block.detail}</span>
                        </button>
                        <details className="mt-1 group">
                          <summary className="cursor-pointer list-none font-mono text-[10px] font-bold text-stone-500 underline decoration-stone-300 underline-offset-2 hover:text-orange-800">
                            삽입될 문장 보기 ({block.text.length.toLocaleString("ko-KR")}자) · 채우는 신호: {block.fills}
                          </summary>
                          <pre className="mt-1.5 max-h-44 overflow-auto whitespace-pre-wrap break-words border-l-2 border-orange-700 bg-white px-2.5 py-2 text-[10.5px] leading-relaxed text-stone-700">
                            {block.text}
                          </pre>
                        </details>
                      </div>
                    </div>
                  </li>
                );
              })}
              {lab.blocks.length === 0 && (
                <li className="py-3 text-xs text-stone-500">초안을 20자 이상 입력하면 GenRank 실측 질문·인용 유형으로 블록 5개가 만들어집니다.</li>
              )}
            </ol>

            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] leading-relaxed text-stone-500">
              <span>
                <b className="text-stone-700">초안 연결</b> · 활성 질문 {lab.questionTotal}개 커버 {lab.baseCovered} → {lab.liveCovered}
              </span>
              <span>· 출처 유형 적합도 {lab.baseFit}% → {lab.liveFit}%</span>
              <span>· FAQPage JSON-LD {lab.faqCount}문항</span>
            </p>
          </div>
        </div>

        {/* ② AI 답변 인용 프리뷰 */}
        <div className="min-w-0 border-t border-stone-900 bg-white lg:border-l lg:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-900 bg-orange-700 px-3.5 py-2 text-white">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-100">
              ② AI 답변 인용 프리뷰 · GenRank {week} 실측 기반
            </p>
            <span className="font-mono text-[10px] font-bold text-orange-100">시뮬레이션 (실제 답변 생성 아님)</span>
          </div>

          <div className="px-3.5 py-3">
            {/* 점수 + 델타 */}
            <div className="flex flex-wrap items-end gap-x-4 gap-y-1.5 border-b border-stone-300 pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">지금 내 원고 인용 적합도</p>
                <p className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="display-serif text-[2.6rem] font-black leading-none text-stone-950 tnum">{lab.liveScore}</span>
                  <span className="text-xs font-bold text-stone-500">/ 100점</span>
                  {lab.gain > 0 && (
                    <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[11px] font-black text-emerald-800">
                      +{lab.gain} (처음 {lab.baseScore})
                    </span>
                  )}
                </p>
              </div>
              <dl className="flex flex-1 flex-wrap justify-end gap-x-4 gap-y-1 text-right">
                <div>
                  <dt className="text-[10px] font-bold text-stone-500">질문 커버</dt>
                  <dd className="font-mono text-sm font-black text-stone-900 tnum">
                    {lab.liveCovered}/{lab.questionTotal}
                  </dd>
                  <div className="mt-0.5 h-1 w-20 overflow-hidden rounded-full bg-stone-200">
                    <div className="h-full bg-orange-700" style={{ width: `${Math.max(2, coveragePct)}%` }} />
                  </div>
                </div>
                <div>
                  <dt className="text-[10px] font-bold text-stone-500">출처 유형 적합도</dt>
                  <dd className="font-mono text-sm font-black text-stone-900 tnum">{lab.liveFit}%</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold text-stone-500">FAQPage 문항</dt>
                  <dd className="font-mono text-sm font-black text-stone-900 tnum">{lab.faqCount}</dd>
                </div>
              </dl>
            </div>

            {/* 대상 질문 + 1위 경쟁사 기록 */}
            {target ? (
              <div className="mt-3">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-700">
                  노리는 질문 · 1위가 비어 있는 자리
                </p>
                <p className="display-serif mt-1 break-keep text-lg font-black leading-snug text-stone-950">
                  “{target.text}”
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold text-stone-600">
                  <a
                    href={target.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-bold text-orange-800 underline decoration-orange-300 underline-offset-2 hover:text-orange-950"
                  >
                    GenRank 질문 원문 <ArrowUpRightIcon className="h-2.5 w-2.5" />
                  </a>
                  {compQ && (
                    <>
                      <span className="text-stone-300">|</span>
                      <span>
                        1위 <b className="text-stone-900">{competitor?.name ?? "경쟁사"}</b>:{" "}
                        {compQ.inclusionRate !== null ? (
                          <>
                            4주 포함률 <b className="text-stone-900">{fmtPct(compQ.inclusionRate, 1)}</b> ({compQ.mentions}/{compQ.trials}회)
                          </>
                        ) : (
                          <>4주 포함률 상위 10개 질문 밖 (≤{fmtPct(Math.min(0.039, ...(competitor?.questions ?? []).map((q) => q.inclusionRate ?? 1)), 1)})</>
                        )}
                        {measuredChannels.length > 0 && <> · 주 채널 {measuredChannels.length}개 중 <b className="text-orange-800">{compQ.zeroChannels}개 0회</b></>}
                      </span>
                    </>
                  )}
                </p>

                {/* 채널별 1위 언급 기록 */}
                {compQ && measuredChannels.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {measuredChannels.map((ch) => (
                      <span
                        key={ch.model_id}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[9.5px] font-bold",
                          ch.mentions === 0 ? "border-stone-300 bg-stone-50 text-stone-500" : "border-orange-700 bg-orange-50 text-orange-900",
                        )}
                        title={`1위 ${competitor?.name}가 ${ch.short}에서 이 질문에 언급된 횟수`}
                      >
                        {ch.short} {ch.mentions}/{ch.trials}
                      </span>
                    ))}
                  </div>
                )}

                {/* 내 초안의 상태 */}
                <div className={cn("mt-3 border-l-2 px-3 py-2", target.covered ? "border-emerald-700 bg-emerald-50/60" : "border-stone-400 bg-stone-50")}>
                  {target.covered ? (
                    <>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-800">✓ 내 초안이 이 질문에 답합니다 — 인용 후보 문장</p>
                      <p className="mt-1 break-keep text-[13px] font-extrabold leading-snug text-stone-900">“{lab.answerSentence ?? target.keywords.join(" · ")}”</p>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">✗ 아직 이 질문에 답하는 문장이 없습니다</p>
                      <p className="mt-1 break-keep text-xs font-semibold leading-relaxed text-stone-600">
                        빠진 키워드: <b className="text-orange-800">{targetMissingKeywords.join(", ") || "질문 문장 그대로"}</b> — 왼쪽 02·03 블록을 켜면 이 질문에 답하는 문장이 초안에 들어갑니다.
                      </p>
                    </>
                  )}
                </div>

                {/* 인용 후보 3조건 */}
                <ul className="mt-2.5 grid gap-1 text-[11px] sm:grid-cols-3">
                  <li className={cn("flex items-center gap-1 border px-2 py-1 font-bold", target.covered ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300 text-stone-500")}>
                    {target.covered ? <CheckIcon className="h-3 w-3" /> : <span className="font-mono">✗</span>} 질문 커버
                  </li>
                  <li className={cn("flex items-center gap-1 border px-2 py-1 font-bold", lab.liveFit >= 70 ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300 text-stone-500")}>
                    {lab.liveFit >= 70 ? <CheckIcon className="h-3 w-3" /> : <span className="font-mono">✗</span>} 출처 유형 {lab.liveFit}%
                  </li>
                  <li className={cn("flex items-center gap-1 border px-2 py-1 font-bold", lab.faqCount > 0 ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-stone-300 text-stone-500")}>
                    {lab.faqCount > 0 ? <CheckIcon className="h-3 w-3" /> : <span className="font-mono">✗</span>} FAQPage {lab.faqCount}문항
                  </li>
                </ul>
              </div>
            ) : (
              <p className="mt-3 text-xs text-stone-500">GenRank 활성 질문이 없어 이 업종은 기본 질문으로 대체했습니다.</p>
            )}

            {/* 실제 AI 답변 6개의 인용 도메인 */}
            {target?.digest && target.digest.responses.length > 0 && (
              <div className="mt-4 border-t border-stone-300 pt-3">
                <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-600">
                  같은 주 GenRank가 수집한 실제 AI 답변 {target.digest.responses.length}개 — 어디를 출처로 달았나
                </h4>
                <ul className="mt-1.5 divide-y divide-stone-200 border-y border-stone-200">
                  {target.digest.responses.map((r) => (
                    <li key={r.model_id} className="py-1.5">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="w-28 shrink-0 text-[11px] font-extrabold text-stone-900">{r.modelName}</span>
                        <span className="min-w-0 flex-1 break-all font-mono text-[10px] font-bold text-orange-800">
                          {r.citations.length > 0 ? r.citations.slice(0, 3).map((c) => c.domain).join(" · ") : "인용 출처 없음"}
                          {r.citationCount > 3 ? ` 외 ${r.citationCount - 3}건` : ""}
                        </span>
                        <span className="font-mono text-[9.5px] font-semibold text-stone-500">
                          브랜드 {r.entityCount}곳{r.citations[0]?.title ? ` · “${r.citations[0].title.slice(0, 26)}”` : ""}
                        </span>
                      </div>
                      <p className="mt-0.5 break-keep text-[10.5px] leading-relaxed text-stone-500">{r.excerpt.slice(0, 96)}{r.excerpt.length > 96 ? "…" : ""}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-3 break-keep text-[10.5px] leading-relaxed text-stone-500">
              이 프리뷰는 <b className="text-stone-700">실제 AI 답변을 새로 생성한 것이 아니라</b>, GenRank.com 공개 API v2의 {week} 실측 응답
              (질문별 4주 포함률·언급 채널·인용 출처·실제 답변 발췌)과 로컬 채점 엔진으로 계산한 결과입니다. 데이터 출처:{" "}
              <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="font-bold text-stone-700 underline decoration-orange-300 underline-offset-2">
                GenRank.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      {/* v8: 1문장 쟁탈전 결과 내보내기 — JSON-LD · 체크리스트 .md · 재검사 .ics · 공유 링크 */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 border border-stone-900 bg-[#fbf9f3] px-3 py-2">
        <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
          이 원고로 내보내기
        </span>
        <CopyButton
          text={lab.livePatch.jsonLd.code}
          label={`JSON-LD 복사 (FAQPage ${lab.faqCount}문항)`}
          copiedLabel="JSON-LD 복사됨"
          variant="dark"
          className="px-2.5 py-1.5 text-[11px]"
          onCopied={(ok) => flash(ok ? "지금 원고 기준 JSON-LD를 복사했습니다." : "복사에 실패했습니다.")}
        />
        <button
          id="lab-download-md"
          type="button"
          onClick={handleLabChecklist}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-900 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-900 transition hover:bg-stone-100"
        >
          {exportDone.md ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <FileTextIcon className="h-3.5 w-3.5" />}
          체크리스트 .md
        </button>
        <button
          id="lab-download-ics"
          type="button"
          onClick={handleLabIcs}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-900 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-900 transition hover:bg-stone-100"
        >
          {exportDone.ics ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <span aria-hidden className="font-mono text-[10px] font-black">ICS</span>}
          재검사 일정 .ics
        </button>
        <button
          id="lab-share-link"
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1 rounded-lg border border-orange-700 bg-white px-2.5 py-1.5 text-[11px] font-bold text-orange-800 transition hover:bg-orange-50"
        >
          {shareCopied ? <CheckIcon className="h-3.5 w-3.5 text-emerald-700" /> : <ArrowUpRightIcon className="h-3.5 w-3.5" />}
          {shareCopied ? "공유 링크 복사됨" : "공유 링크 복사"}
        </button>
        {preferredSlug && lab.target?.slug === preferredSlug && (
          <span className="ml-auto font-mono text-[10px] font-semibold text-orange-800">
            퀴즈에서 고른 질문 “{lab.target.text}” 고정
          </span>
        )}
      </div>
      {exportNotice && (
        <p role="status" className="mt-1 border border-orange-300 bg-orange-50 px-3 py-1.5 text-[11px] font-bold text-orange-900">
          {exportNotice}
        </p>
      )}
    </section>
  );
}
