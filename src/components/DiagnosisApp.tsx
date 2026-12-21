"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { EXAMPLE_PRESETS, findExamplePreset, type ExamplePreset } from "@/lib/examples";
import { MAKER, MAKER_OBSERVATIONS } from "@/lib/maker";
import type { ApiErrorResponse, PatchApiResponse } from "@/lib/types";
import type { WeeklyChangeSummary } from "@/lib/weekly";
import CategoryPicker, { type SelectedCategory } from "./CategoryPicker";
import ResultView from "./ResultView";
import { AlertIcon, ArrowUpRightIcon, CheckIcon, FileTextIcon, GlobeIcon, InfoIcon, LoaderIcon, TargetIcon, TrendingUpIcon } from "./Icons";
import { SourceLink, cn } from "./ui";

const MIN_DRAFT_CHARS = 20;
const MAX_DRAFT_CHARS = 3000;

const PHASES = [
  "GenRank 실제 AI 질문(/questions)과 인용 출처(/citations)를 불러오는 중…",
  "초안에서 커버한 질문·누락된 질문 갭을 대조하는 중…",
  "이 업종 AI 선호 출처 유형 대비 구조 적합도를 채점하는 중…",
  "JSON-LD·Before→After 원고 패치와 전/후 시뮬레이션을 생성하는 중…",
];

const FEATURES = [
  {
    number: "01",
    title: "내 초안 AI 인용 적합도 채점",
    description:
      "발행 직전 초안을 GenRank에 실제로 측정된 이 업종 AI 질문과 인용 출처 데이터에 대조해 100점 만점으로 채점합니다.",
  },
  {
    number: "02",
    title: "누락 질문 갭 · 선호 출처 유형 구조 갭",
    description:
      "AI가 자주 묻는 질문 중 초안이 빠뜨린 질문과, AI가 실제로 인용하는 출처 유형(포털·커뮤니티·디렉터리 등) 대비 부족한 구조를 짚습니다.",
  },
  {
    number: "03",
    title: "원클릭 AI 인용 패치",
    description:
      "홈페이지 head에 붙일 JSON-LD(FAQPage + LocalBusiness/Service)와 네이버 블로그·티스토리용 Before→After 구조화 원고를 바로 복사합니다.",
  },
  {
    number: "04",
    title: "패치 전 → 후 커버리지 시뮬레이션",
    description:
      "같은 기준으로 패치본을 다시 채점해 질문 커버리지와 AI 인용 적합도가 얼마나 오르는지 비교합니다.",
  },
  {
    number: "05",
    title: "실제 URL 크롤 검사 × GenRank 대조",
    description:
      "내 홈페이지 URL을 넣으면 서버가 실제 HTML을 크롤해 title·meta description·og:image·JSON-LD(FAQPage/LocalBusiness)·FAQ·h1·img alt를 검사하고, AI 인용 출처 도메인에 내 도메인이 있는지·GenRank 활성 질문을 내 페이지가 답하는지 대조합니다.",
  },
  {
    number: "06",
    title: "GEO 발견 — 응답을 교차해야 보이는 사실",
    description:
      "순위(rankings)·4주 언급 매트릭스(matrix)·인용 출처(citations)·동시 언급(graph)을 맞대어 채널별 출처 인용률 격차·인용 도메인 편중·채널별 1위 불일치·채널 쏠림 브랜드를 근거 수치와 함께 보여 줍니다.",
  },
];

const AUDIENCE = [
  {
    tag: "누가",
    title: "소상공인 · 웹제작자 · 마케터",
    body: "가게 소개글·FAQ·블로그를 직접 쓰는 소상공인, 고객 홈페이지에 구조화 데이터를 넣는 웹제작자, 콘텐츠를 발행하는 마케터.",
  },
  {
    tag: "언제",
    title: "발행하기 직전 3분",
    body: "“‘이 초안이 ChatGPT·네이버 AI·Claude에 인용될까?’”가 궁금한 순간. 초안을 붙여넣고 발행 전에 채점합니다.",
  },
  {
    tag: "기존 대비",
    title: "감으로 쓰기 → 패치 원고를 그대로 발행",
    body: "순위만 보고 어떤 질문이 빠졌는지 모른 채 쓰던 글을, 실제 AI 질문·인용 출처 유형과 대조해 빠진 질문과 구조를 채운 JSON-LD·원고로 고칩니다.",
  },
];

const PRINCIPLES = [
  {
    title: "AI 답변은 ‘질문에 답하는 글’을 인용합니다",
    body: "그래서 순위표를 다시 그리지 않고, 내 초안이 실제 AI 질문에 답하고 있는지부터 봅니다.",
  },
  {
    title: "가장 싸게 고칠 수 있는 순간은 발행 직전 3분입니다",
    body: "발행 후 몇 주를 기다리지 않고, 올리기 전에 빠진 질문과 구조를 바로 채웁니다.",
  },
  {
    title: "실제로 발행되는 것은 ‘복붙할 수 있는 패치’뿐입니다",
    body: "입력한 그대로 홈페이지 head용 JSON-LD와 네이버 블로그·티스토리용 원고 패치를 복사하게 해 줍니다.",
  },
];

export type LatestWeek = {
  weekStart: string;
  isoLabel: string;
  basisDate: string;
  rangeLabel: string;
  short: string;
  full: string;
};

/* ── 내 진단 기록 (localStorage, 서버 전송 없음) ── */
const HISTORY_KEY = "geopatch:history:v1";
const MAX_HISTORY = 8;

interface HistoryEntry {
  id: string;
  savedAt: string;
  categoryKey: string;
  categoryName: string;
  brand: string;
  draft: string;
  url?: string;
  weekStart: string;
  weekLabel: string;
  before: number;
  after: number;
  grade: string;
  afterGrade: string;
}

function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is HistoryEntry => Boolean(item && typeof item === "object" && typeof (item as HistoryEntry).brand === "string" && typeof (item as HistoryEntry).categoryKey === "string")).slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function writeHistory(entries: HistoryEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY)));
  } catch {
    // 저장 공간이 꾹 찼거나 시크릿 모드여도 채점 자체는 계속 동작한다.
  }
}

export default function DiagnosisApp({
  latestWeek,
  weeklySummary,
  exampleSlot,
  heroFindings,
}: {
  latestWeek: LatestWeek | null;
  weeklySummary?: WeeklyChangeSummary | null;
  exampleSlot?: ReactNode;
  heroFindings?: ReactNode;
}) {
  const [selected, setSelected] = useState<SelectedCategory | null>(null);
  const [brand, setBrand] = useState("");
  const [draft, setDraft] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [result, setResult] = useState<PatchApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeExampleKey, setActiveExampleKey] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyReady, setHistoryReady] = useState(false);
  const [liveWeekStart, setLiveWeekStart] = useState<string | null>(null);

  const brandInputRef = useRef<HTMLInputElement>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastAttemptRef = useRef<{ category: SelectedCategory; brand: string; draft: string; url: string } | null>(null);
  const autoRanRef = useRef(false);
  const weekChip = latestWeek ? latestWeek.short : null;

  // 이 브라우저에 저장된 내 진단 기록 불러오기 (서버 전송 없음 — 하이드레이션 뒤 지연 로드)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHistory(readHistory());
      setHistoryReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // 새 측정 주차가 관측됐는지 서버 캐시 상태 확인 (재방문 알림용)
  useEffect(() => {
    let cancelled = false;
    fetch("/api/genrank/freshness", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { latestWeekSeen?: string | null } | null) => {
        if (!cancelled && data?.latestWeekSeen) setLiveWeekStart(data.latestWeekSeen);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const runPatch = useCallback(
    async (
      category: SelectedCategory,
      brandName: string,
      draftText: string,
      siteUrlInput = "",
      options: { pushUrl?: boolean; saveHistory?: boolean } = {},
    ) => {
      const trimmedBrand = brandName.trim();
      const trimmedDraft = draftText.trim().slice(0, MAX_DRAFT_CHARS);
      const trimmedUrl = siteUrlInput.trim().slice(0, 300);
      if (!category?.key) {
        setError("업종을 먼저 선택해 주세요.");
        return;
      }
      if (!trimmedBrand) {
        setError("가게·서비스명을 입력해 주세요. JSON-LD와 원고 패치에 사용됩니다.");
        brandInputRef.current?.focus();
        return;
      }
      if (trimmedDraft.length < MIN_DRAFT_CHARS) {
        setError(`발행 직전 초안을 ${MIN_DRAFT_CHARS}자 이상 붙여넣어 주세요. (현재 ${trimmedDraft.length}자)`);
        draftRef.current?.focus();
        return;
      }

      lastAttemptRef.current = { category, brand: trimmedBrand, draft: trimmedDraft, url: trimmedUrl };
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setLoadingPhase(0);
      setSlow(false);
      setError(null);
      setResult(null);

      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 28000);

      try {
        const response = await fetch("/api/genrank/patch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category: category.key, brand: trimmedBrand, draft: trimmedDraft, ...(trimmedUrl ? { url: trimmedUrl } : {}) }),
          signal: controller.signal,
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as PatchApiResponse | ApiErrorResponse | null;
        if (!response.ok || !payload || payload.ok !== true) {
          const message =
            payload && payload.ok === false
              ? payload.error
              : response.status === 429
                ? "GenRank API 호출 한도에 걸렸습니다. 1분 뒤 다시 시도해 주세요."
                : response.status >= 500
                  ? `GenRank API가 일시적으로 응답하지 않습니다 (HTTP ${response.status}). 잠시 후 다시 시도해 주세요.`
                  : `채점에 실패했습니다 (HTTP ${response.status}). 잠시 후 다시 시도해 주세요.`;
          throw new Error(message);
        }

        setResult(payload);
        setSelected({
          key: payload.diagnosis.category.key,
          name_ko: payload.diagnosis.category.name,
          name_en: payload.diagnosis.category.nameEn,
          level: payload.diagnosis.category.level,
        });
        setBrand(payload.diagnosis.brand.input);
        setDraft(payload.patch.manuscript.before);

        // 내 진단 기록 — 이 브라우저 localStorage에 저장 (서버 전송 없음)
        if (options.saveHistory !== false) {
          const entry: HistoryEntry = {
            id: `${payload.diagnosis.category.key}:${payload.diagnosis.brand.input}`,
            savedAt: new Date().toISOString(),
            categoryKey: payload.diagnosis.category.key,
            categoryName: payload.diagnosis.category.name,
            brand: payload.diagnosis.brand.input,
            draft: payload.patch.manuscript.before.slice(0, MAX_DRAFT_CHARS),
            url: trimmedUrl || undefined,
            weekStart: payload.diagnosis.meta.weekStart,
            weekLabel: payload.patch.week?.short ?? payload.diagnosis.meta.weekStart,
            before: payload.patch.score.total,
            after: payload.patch.simulation.after.total,
            grade: payload.patch.score.grade,
            afterGrade: payload.patch.simulation.after.grade,
          };
          setHistory((prev) => {
            const next = [entry, ...prev.filter((item) => item.id !== entry.id)].slice(0, MAX_HISTORY);
            writeHistory(next);
            return next;
          });
        }

        if (options.pushUrl !== false) {
          const url = new URL(window.location.href);
          url.searchParams.set("category", payload.diagnosis.category.key);
          url.searchParams.set("brand", payload.diagnosis.brand.input);
          if (payload.patch.manuscript.before.length <= 1200) url.searchParams.set("draft", payload.patch.manuscript.before);
          else url.searchParams.delete("draft");
          if (trimmedUrl) url.searchParams.set("url", trimmedUrl);
          else url.searchParams.delete("url");
          window.history.replaceState(null, "", url.toString());
        }

        window.setTimeout(() => {
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          if (timedOut) {
            setError("응답이 28초 안에 오지 않아 요청을 취소했습니다(느린 응답). 잠시 후 '다시 시도'를 눌러 주세요. — GenRank API가 느리거나 페이지 크롤이 지연될 때 생길 수 있습니다.");
          }
          return;
        }
        if (err instanceof TypeError) {
          setError("네트워크에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.");
        } else {
          setError(err instanceof Error ? err.message : "채점 중 알 수 없는 오류가 발생했습니다.");
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (abortRef.current === controller) {
          setLoading(false);
          setSlow(false);
          abortRef.current = null;
        }
      }
    },
    [],
  );

  // 공유 링크(?category=&brand=&draft=)로 진입하면 자동으로 다시 채점한다.
  useEffect(() => {
    if (autoRanRef.current) return;
    autoRanRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const categoryKey = params.get("category");
    const brandParam = params.get("brand");
    const draftParam = params.get("draft");
    const urlParam = params.get("url") ?? "";
    if (categoryKey && brandParam) {
      const timer = window.setTimeout(() => {
        const preset = findExamplePreset(categoryKey);
        const category: SelectedCategory = { key: categoryKey, name_ko: preset?.label ?? categoryKey };
        setSelected(category);
        setBrand(brandParam);
        setSiteUrl(urlParam);
        if (preset) setActiveExampleKey(preset.key);
        if (draftParam && draftParam.trim().length >= MIN_DRAFT_CHARS) {
          setDraft(draftParam);
          void runPatch(category, brandParam, draftParam, urlParam);
        } else {
          setDraft(preset && preset.brand === brandParam ? preset.draft : "");
          setError("공유 링크에 초안이 빠져 있습니다(초안이 1,200자를 넘으면 링크에서 빠집니다). 초안을 붙여넣고 다시 채점해 주세요.");
        }
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [runPatch]);

  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => {
      setLoadingPhase((prev) => (prev + 1) % PHASES.length);
    }, 1300);
    const slowTimer = window.setTimeout(() => setSlow(true), 6000);
    return () => {
      clearInterval(timer);
      window.clearTimeout(slowTimer);
    };
  }, [loading]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) {
      setError("업종을 먼저 선택해 주세요.");
      return;
    }
    if (!brand.trim()) {
      setError("가게·서비스명을 입력해 주세요.");
      brandInputRef.current?.focus();
      return;
    }
    if (draft.trim().length < MIN_DRAFT_CHARS) {
      setError(`발행 직전 초안을 ${MIN_DRAFT_CHARS}자 이상 붙여넣어 주세요. 아래 예시 초안으로 바로 체험해 볼 수도 있습니다.`);
      draftRef.current?.focus();
      return;
    }
    setActiveExampleKey(null);
    void runPatch(selected, brand, draft, siteUrl);
  };

  const handleExample = (preset: ExamplePreset) => {
    if (loading) return;
    const category: SelectedCategory = { key: preset.key, name_ko: preset.label };
    setActiveExampleKey(preset.key);
    setSelected(category);
    setBrand(preset.brand);
    setDraft(preset.draft);
    setError(null);
    void runPatch(category, preset.brand, preset.draft, siteUrl);
  };

  const handleCategorySelect = (category: SelectedCategory) => {
    setSelected(category);
    setActiveExampleKey(null);
    setError(null);
  };

  const retry = () => {
    const last = lastAttemptRef.current;
    if (last) void runPatch(last.category, last.brand, last.draft, last.url);
  };

  // 내 진단 기록 → 같은 업종·브랜드·초안으로 바로 다시 채점 (새 측정 주차 확인 버튼)
  const recheckEntry = (entry: HistoryEntry) => {
    if (loading) return;
    const preset = findExamplePreset(entry.categoryKey);
    const category: SelectedCategory = { key: entry.categoryKey, name_ko: entry.categoryName || preset?.label || entry.categoryKey };
    setActiveExampleKey(preset ? preset.key : null);
    setSelected(category);
    setBrand(entry.brand);
    setDraft(entry.draft);
    setSiteUrl(entry.url ?? "");
    setError(null);
    void runPatch(category, entry.brand, entry.draft, entry.url ?? "");
  };

  const removeHistoryEntry = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeHistory(next);
      return next;
    });
  };

  const latestWeekStart = [latestWeek?.weekStart ?? null, liveWeekStart].filter(Boolean).sort().slice(-1)[0] ?? null;
  const newerWeekEntry = latestWeekStart ? history.find((item) => item.weekStart && item.weekStart < latestWeekStart) ?? null : null;
  const newerWeekLabel = latestWeekStart ? latestWeekStart : null;

  return (
    <div className="min-h-screen text-stone-900">
      {/* Header: 잉크 바 */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-900 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEO Patch Studio 홈">
            <span className="flex h-8 w-8 items-center justify-center border border-stone-100/60 font-mono text-[11px] font-black tracking-tight text-stone-100">
              GP
            </span>
            <span className="leading-tight">
              <span className="display-serif block text-[15px] font-black tracking-tight text-stone-50">GEO Patch Studio</span>
              <span className="hidden text-[10px] font-medium text-stone-400 sm:block">
                내 글·홈페이지 AI 인용 패치 스튜디오 · GenRank 공모전 개발 트랙 0197
              </span>
            </span>
          </Link>
          <div className="flex w-full items-center justify-between gap-1.5 text-xs font-semibold text-stone-300 sm:w-auto sm:justify-end">
            {weekChip && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-600 px-2.5 py-1 text-[10px] font-extrabold text-stone-100 sm:text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                <span className="hidden sm:inline">GenRank </span>측정 주차 {weekChip}
              </span>
            )}
            {weeklySummary && (
              <span
                className="hidden whitespace-nowrap border border-stone-700 px-2 py-1 font-mono text-[10px] font-bold text-stone-300 lg:inline-flex"
                title={weeklySummary.detailLine}
              >
                전주 대비 ▲{weeklySummary.risers} ▼{weeklySummary.fallers}
              </span>
            )}
            <a href="#how-it-works" className="hidden rounded px-2.5 py-1.5 transition hover:bg-stone-800 md:inline-flex">
              작동 방식
            </a>
            <a
              href="https://www.genrank.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-2.5 py-1.5 transition hover:bg-stone-800"
            >
              GenRank.com <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        {/* Hero — 짧게: 바로 아래에 입력란이 보이도록 */}
        <section className="paper-grid">
          <div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center border border-stone-900 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-stone-900 sm:tracking-[0.12em]">
                  매주 일요일 측정 직후 → 월요일 아침 3분
                </span>
                <span className="inline-flex items-center border border-stone-400 px-2.5 py-1 font-mono text-[10px] font-bold text-stone-600">
                  GenRank API v2{latestWeek ? ` · 측정 주차 ${latestWeek.short}` : ""}
                </span>
                {weeklySummary && (
                  <span
                    className="inline-flex items-center border border-orange-700 bg-orange-50 px-2.5 py-1 font-mono text-[10px] font-bold text-orange-800"
                    title={`${weeklySummary.detailLine} · ${weeklySummary.brandLine}`}
                  >
                    전주({weeklySummary.previousLabel ?? "–"}) 대비 ▲{weeklySummary.risers} ▼{weeklySummary.fallers}
                  </span>
                )}
                <SourceLink />
              </div>

              <h1 className="display-serif mt-2.5 text-[2.25rem] font-black leading-[1.1] tracking-tight text-stone-950 sm:mt-3.5 sm:text-[3.4rem]">
                이 초안, <span className="text-orange-700">AI가 인용할까?</span>
              </h1>
              <p className="mt-2.5 max-w-3xl break-keep text-[16px] font-extrabold leading-snug text-stone-950 sm:text-[18px]">
                매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 <span className="text-orange-700">월요일 아침 3분</span> 만에 진단하고{" "}
                <span className="text-orange-700">JSON-LD·원고 패치</span>를 바로 적용하는{" "}
                <span className="underline decoration-orange-400 decoration-2 underline-offset-4">소상공인·에디터용 스튜디오</span>
              </p>
              <p className="mt-1.5 max-w-3xl break-keep text-xs font-medium leading-relaxed text-stone-600">
                업종·초안만 넣으면 GenRank 실제 AI 질문·인용 출처와 대조해 채점 · 결과는 이 브라우저에 저장, 새 측정 주차 때 알림
              </p>
              {heroFindings}
            </div>
          </div>

          {/* Input Card — 첫 화면 바로 아래 */}
          <div className="mx-auto mt-5 max-w-4xl">
            <form onSubmit={handleSubmit} className="card p-4 sm:p-5">
              <div className="grid gap-3 md:grid-cols-[1.05fr_1fr] md:items-end">
                <div className="relative z-20">
                  <label htmlFor="category-trigger" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                    01 업종 선택
                  </label>
                  <CategoryPicker selected={selected} onSelect={handleCategorySelect} />
                </div>

                <div>
                  <label htmlFor="brand-input" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                    02 내 가게·서비스명 <span className="font-sans font-semibold normal-case tracking-normal text-stone-400">(JSON-LD·원고 패치에 사용)</span>
                  </label>
                  <div className="flex h-12 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3.5 transition focus-within:border-orange-700 focus-within:ring-2 focus-within:ring-orange-100">
                    <input
                      id="brand-input"
                      ref={brandInputRef}
                      value={brand}
                      onChange={(event) => setBrand(event.target.value)}
                      maxLength={60}
                      placeholder="예: 미소플러스치과 (신규·미순위 브랜드도 OK)"
                      className="h-full w-full bg-transparent text-sm font-semibold text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:outline-none"
                      autoComplete="off"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="draft-input" className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                    03 발행 직전 초안 붙여넣기 <span className="font-sans font-semibold normal-case tracking-normal text-stone-400">— 홈페이지 소개글 · FAQ · 네이버 블로그 초안 모두 OK</span>
                  </label>
                  <span className="font-mono text-[10px] font-semibold text-stone-400 tnum">
                    {draft.length.toLocaleString("ko-KR")} / {MAX_DRAFT_CHARS.toLocaleString("ko-KR")}자
                  </span>
                </div>
                <textarea
                  id="draft-input"
                  ref={draftRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value.slice(0, MAX_DRAFT_CHARS))}
                  rows={6}
                  maxLength={MAX_DRAFT_CHARS}
                  placeholder={`여기에 발행할 소개글·FAQ·블로그 초안을 붙여넣으세요. (${MIN_DRAFT_CHARS}자 이상)\n예: 미소플러스치과는 서울 강남에서 임플란트와 교정 치료를 제공하는 치과입니다. …`}
                  className="w-full resize-y rounded-lg border border-stone-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-stone-800 placeholder:text-stone-400 focus:border-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-100"
                />
              </div>

              {/* 선택: 실제 홈페이지 URL 크롤 검사 × GenRank 교차 */}
              <div className="mt-3">
                <label htmlFor="url-input" className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                  04 내 홈페이지 URL <span className="font-sans font-semibold normal-case tracking-normal text-stone-400">(선택 — 실제 페이지를 서버에서 크롤해 meta·JSON-LD·FAQ를 GenRank 질문·인용 도메인과 대조)</span>
                </label>
                <div className="flex h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3.5 transition focus-within:border-orange-700 focus-within:ring-2 focus-within:ring-orange-100">
                  <GlobeIcon className="h-4 w-4 shrink-0 text-stone-400" />
                  <input
                    id="url-input"
                    ref={urlInputRef}
                    type="url"
                    inputMode="url"
                    value={siteUrl}
                    onChange={(event) => setSiteUrl(event.target.value.slice(0, 300))}
                    maxLength={300}
                    placeholder="https://my-site.com (비워 두면 초안만으로 채점)"
                    className="h-full w-full bg-transparent text-sm font-semibold text-stone-900 placeholder:font-normal placeholder:text-stone-400 focus:outline-none"
                    autoComplete="url"
                  />
                  {siteUrl && (
                    <button type="button" onClick={() => setSiteUrl("")} className="shrink-0 rounded border border-stone-300 px-2 py-1 text-[10px] font-bold text-stone-600 hover:border-orange-700 hover:text-orange-800" aria-label="URL 지우기">
                      지우기
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-stone-500">
                  서버가 페이지 HTML을 직접 크롤(8초·사설망 차단)해 meta·JSON-LD·FAQ를 검사하고, AI 인용 도메인·GenRank 활성 질문과 대조합니다.
                </p>
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-stone-200 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">예시 초안 원클릭 채우기 + 채점</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {EXAMPLE_PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        disabled={loading}
                        onClick={() => handleExample(preset)}
                        title={`${preset.label} — '${preset.brand}'의 ${preset.draftTitle}로 바로 채점·패치 (${preset.blurb})`}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition disabled:opacity-60",
                          activeExampleKey === preset.key
                            ? "border-orange-700 bg-orange-50 text-orange-800"
                            : "border-stone-300 bg-white text-stone-700 hover:border-orange-700 hover:text-orange-800",
                        )}
                      >
                        {preset.label}
                        <span className="hidden font-medium text-stone-400 xl:inline">· {preset.draftTitle}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={cn(
                    "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-orange-700 px-6 text-sm font-extrabold text-white transition hover:bg-orange-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2",
                    loading && "cursor-wait opacity-70",
                  )}
                >
                  {loading ? <LoaderIcon className="h-4 w-4 animate-spin" /> : <TargetIcon className="h-4 w-4" />}
                  {loading ? "채점·패치 중…" : "AI 인용 적합도 채점 + 패치 받기"}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-stone-500">
                예시 4개 업종은 GenRank API v2 실측 스냅샷({latestWeek ? `측정 주차 ${latestWeek.short}` : "2026-52주"})으로 즉시 열리고, 그 외 업종·브랜드는 실시간 API로 불러옵니다. API 키는 서버에서만 사용합니다.
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-400">예시 전용 페이지</span>
                {EXAMPLE_PRESETS.map((preset) => (
                  <Link key={preset.key} href={`/c/${preset.key}`} className="font-semibold text-stone-700 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
                    {preset.label} 리포트
                  </Link>
                ))}
              </p>
            </form>

            {/* 새 측정 주차 알림 — 저장된 진단보다 새 week_start가 관측되면 재방문 시 알려 준다 */}
            {historyReady && newerWeekEntry && (
              <div className="mt-4 border border-orange-700 bg-orange-50 px-4 py-3.5">
                <p className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-800">
                  <TrendingUpIcon className="h-3.5 w-3.5" /> 새 측정 주차 알림 · 주간 재검사
                </p>
                <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="break-keep text-xs font-semibold leading-relaxed text-stone-900">
                    새 GenRank 측정 주차(<span className="font-mono">{newerWeekLabel}</span>)가 나왔습니다. <b>{newerWeekEntry.weekLabel}</b>에 진단한{" "}
                    <b>{newerWeekEntry.brand}</b> ({newerWeekEntry.categoryName})를 같은 초안·URL로 다시 채점해 순위·질문·인용 변화를 확인하세요.
                  </p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => recheckEntry(newerWeekEntry)}
                    className="shrink-0 self-start rounded-md bg-orange-700 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-orange-800 disabled:opacity-60 sm:self-auto"
                  >
                    {newerWeekEntry.brand} 다시 채점
                  </button>
                </div>
              </div>
            )}

            {/* 내 진단 기록 (localStorage) */}
            {historyReady && history.length > 0 && (
              <div className="mt-4 border border-stone-300 bg-[#fbf9f3]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300 px-3.5 py-2">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-600">
                    <FileTextIcon className="h-3.5 w-3.5" /> 내 진단 기록 · 이 브라우저에 저장됨 {history.length}건 (서버 전송 없음)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      writeHistory([]);
                    }}
                    className="text-[10px] font-semibold text-stone-500 underline underline-offset-2 hover:text-orange-800"
                  >
                    기록 비우기
                  </button>
                </div>
                <ul className="divide-y divide-stone-200">
                  {history.slice(0, 4).map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-stone-900">
                          {entry.brand} <span className="font-semibold text-stone-500">· {entry.categoryName} · {entry.weekLabel}</span>
                        </p>
                        <p className="font-mono text-[10.5px] font-bold text-stone-600">
                          {entry.before}점({entry.grade}) → 패치 후 {entry.after}점({entry.afterGrade}) · {new Date(entry.savedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" })}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => recheckEntry(entry)}
                          className="rounded border border-stone-900 bg-white px-2.5 py-1 text-[10.5px] font-bold text-stone-900 transition hover:bg-stone-900 hover:text-stone-50 disabled:opacity-60"
                        >
                          다시 채점
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHistoryEntry(entry.id)}
                          className="rounded border border-stone-300 px-2 py-1 text-[10.5px] font-bold text-stone-500 transition hover:border-orange-700 hover:text-orange-800"
                          aria-label={`${entry.brand} 기록 삭제`}
                        >
                          삭제
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                {history.length > 4 && <p className="border-t border-stone-200 px-3.5 py-1.5 text-[10px] text-stone-500">최근 4건만 표시 · 전체 {history.length}건 저장됨</p>}
              </div>
            )}
            {(!historyReady || history.length === 0) && (
              <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-stone-500">
                <InfoIcon className="h-3.5 w-3.5" /> 채점하면 이 브라우저에 자동 저장되어(localStorage · 서버 전송 없음) 다음에 <b className="text-stone-700">다시 채점</b>할 수 있고, 새 측정 주차가 나오면 첫 화면에서 알려 드립니다.
              </p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="mx-auto mt-4 max-w-4xl">
              <div role="alert" className="flex flex-col gap-3 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 font-semibold">
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </p>
                <button type="button" onClick={retry} className="shrink-0 self-start rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 sm:self-auto">
                  다시 시도
                </button>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="mx-auto mt-6 max-w-4xl rounded-lg border border-stone-300 bg-[#fbf9f3] p-6 sm:p-8">
              <div className="flex flex-col items-center text-center">
                <LoaderIcon className="h-7 w-7 animate-spin text-orange-700" />
                <p className="display-serif mt-3 text-lg font-black text-stone-950">초안을 AI 인용 관점에서 채점하고 패치를 만들고 있어요</p>
                <p className="mt-1 text-xs text-stone-500">
                  {selected?.name_ko} · {brand} · 초안 {draft.trim().length.toLocaleString("ko-KR")}자
                </p>
              </div>
              <ul className="mx-auto mt-5 max-w-xl space-y-2">
                {PHASES.map((phase, index) => {
                  const state = index < loadingPhase ? "done" : index === loadingPhase ? "active" : "todo";
                  return (
                    <li
                      key={phase}
                      className={cn(
                        "flex items-start gap-2.5 rounded-md px-3 py-2 text-xs transition-colors",
                        state === "done" && "bg-emerald-50/70 text-emerald-700",
                        state === "active" && "bg-orange-50 font-bold text-orange-800",
                        state === "todo" && "text-stone-400",
                      )}
                    >
                      {state === "done" ? <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : state === "active" ? <LoaderIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" /> : <span className="mt-1 ml-0.5 h-2 w-2 shrink-0 rounded-full bg-stone-300" />}
                      <span>{phase}</span>
                    </li>
                  );
                })}
              </ul>
              {slow && (
                <p role="status" className="mx-auto mt-4 max-w-xl rounded-md border border-orange-300 bg-orange-50 px-3 py-2 text-center text-[11px] font-semibold leading-relaxed text-orange-900">
                  응답이 평소보다 늦어지고 있어요. GenRank API가 느리거나 홈페이지 크롤·분석이 오래 걸리는 중입니다. 28초까지 기다린 뒤에도 응답이 없으면 안내를 띄우고 요청을 취소합니다.
                </p>
              )}
            </div>
          )}
        </section>

        {/* 실제 예시 결과 미리보기 (서버 렌더) */}
        {!result && !loading && exampleSlot}

        {/* Features (결과 없을 때) */}
        {!result && !loading && (
          <section id="how-it-works" className="mt-12 scroll-mt-24 sm:mt-16">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone-900 pb-2">
              <h2 className="display-serif text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
                순위표가 아니라, <span className="text-orange-700">발행 전 패치</span>입니다
              </h2>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">How it works · 01–06</p>
            </div>
            <ol className="mt-5 grid gap-0 sm:grid-cols-2">
              {FEATURES.map((feature, index) => (
                <li key={feature.number} className={cn("flex gap-3 border-stone-200 px-1 py-4 sm:px-4", index % 2 === 1 && "sm:border-l", index > 1 && "border-t")}>
                  <span className="display-serif text-2xl font-black leading-none text-orange-700">{feature.number}</span>
                  <div>
                    <h3 className="text-sm font-extrabold text-stone-950">{feature.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">{feature.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-stone-500">
              <span className="inline-flex items-center gap-1">
                <CheckIcon className="h-3.5 w-3.5" /> API 키는 서버에서만 사용 · 브라우저에 노출되지 않음
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckIcon className="h-3.5 w-3.5" /> 데이터 출처 표기: GenRank.com · 측정 주차{latestWeek ? ` ${latestWeek.short}` : ""}
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckIcon className="h-3.5 w-3.5" /> 기존 브랜드 순위 진단은 결과 아래 ‘경쟁 환경 참고 근거’로만 함께 제공
              </span>
            </div>
          </section>
        )}

        {/* 누가 · 언제 · 원칙 · 만든 사람의 문제의식 — 입력·예시 결과 아래로 배치 */}
        {!result && !loading && (
          <>
            <section aria-labelledby="audience-title" className="mt-12 scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone-900 pb-2">
                <h2 id="audience-title" className="display-serif text-xl font-black tracking-tight text-stone-950 sm:text-2xl">
                  누가, 언제, 왜 여나요?
                </h2>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">Who · When · Why</p>
              </div>
              <div className="grid gap-0 border-b border-stone-900 sm:grid-cols-3">
                {AUDIENCE.map((item, index) => (
                  <div key={item.tag} className={cn("px-1 py-4 sm:px-4", index > 0 && "border-t border-stone-300 sm:border-l sm:border-t-0 sm:border-stone-300", index === 0 && "sm:pl-0")}>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-700">{item.tag}</p>
                    <p className="display-serif mt-1 text-base font-black leading-snug text-stone-950">{item.title}</p>
                    <p className="mt-1.5 break-keep text-xs leading-relaxed text-stone-600">{item.body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="principles-title" className="mt-10 border-l-2 border-stone-900 pl-4">
              <h2 id="principles-title" className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">
                이 스튜디오의 원칙
              </h2>
              <ol className="mt-2 grid gap-2 sm:grid-cols-3">
                {PRINCIPLES.map((principle, index) => (
                  <li key={principle.title} className="text-[12px] leading-snug">
                    <span className="mr-1.5 font-mono text-[10px] font-black text-orange-700">{String(index + 1).padStart(2, "0")}</span>
                    <b className="text-stone-900">{principle.title}</b>
                    <span className="block text-stone-600">{principle.body}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* 만든 사람의 문제의식 — 부산 소상공인 웹 스튜디오 TP스튜디오 */}
            <section aria-labelledby="maker-note" className="mt-10 border border-stone-900 bg-[#fbf9f3]">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone-900 bg-stone-900 px-4 py-2.5 text-stone-50">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-300">만든 사람의 문제의식 · Maker’s note</p>
                  <h2 id="maker-note" className="display-serif mt-0.5 text-lg font-black leading-snug tracking-tight sm:text-xl">
                    부산 소상공인 웹 스튜디오 {MAKER.studio}, 홈페이지를 만들며 ‘발행 전 점검표’가 없던 문제를 겪었습니다
                  </h2>
                </div>
                <p className="font-mono text-[10px] font-semibold text-stone-300">{MAKER.role}</p>
              </div>
              <ol className="grid gap-0 sm:grid-cols-3">
                {MAKER_OBSERVATIONS.map((item, index) => (
                  <li
                    key={item.number}
                    className={cn(
                      "px-4 py-3.5",
                      index > 0 && "border-t border-stone-300 sm:border-l sm:border-t-0 sm:border-stone-300",
                    )}
                  >
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-700">
                      {item.number} · {item.tag}
                    </p>
                    <p className="mt-1 text-xs font-extrabold leading-snug text-stone-950">{item.title}</p>
                    <p className="mt-1.5 break-keep text-[11.5px] leading-relaxed text-stone-700">{item.body}</p>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        {/* Result */}
        <div ref={resultRef} className="scroll-mt-20">
          {result && (
            <div className="mt-10 sm:mt-12">
              <ResultView data={result} />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t-2 border-stone-900 bg-stone-900 text-stone-300">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center border border-stone-500 font-mono text-[10px] font-black text-stone-100">GP</span>
              <p className="display-serif text-sm font-black text-stone-50">GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone-400">
              발행 직전 초안을 GenRank.com 공개 API v2(한국어 인덱스)의 실제 AI 질문·인용 출처와 대조해 채점하고, JSON-LD(FAQPage + LocalBusiness/Service)와
              구조화 원고 패치, 패치 전/후 예상 커버리지 시뮬레이션을 자동 생성합니다.
            </p>
            <p className="mt-1 text-[11px] font-semibold text-stone-300">
              GenRank 측정 주차 {latestWeek ? latestWeek.short : "–"} (API week_start {latestWeek?.weekStart ?? "–"}) · 데이터 출처: GenRank.com
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
              응답은 서버 메모리에 캐시하며, 더 새로운 측정 주차(week_start)가 응답에서 관측되면 이전 주차 캐시를 버리고 다시 조회합니다.
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500">
              GenRank.com 공모전 개발 트랙 출품작 · 참가번호 0197 · 본 서비스는 GenRank.com 공식 사이트가 아닌 공모전 출품 웹앱입니다.
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-stone-400">
              만든 사람: {MAKER.role} {MAKER.studio} — {MAKER.portfolio.join(" · ")} 데모 홈페이지와 {MAKER.blog}를 쓰며 겪은 문제의식에서 시작했습니다.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-xs text-stone-400">
            <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-extrabold text-stone-100 underline decoration-orange-500 underline-offset-4 hover:text-orange-300">
              출처: GenRank.com <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </a>
            <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:text-stone-100 hover:underline">
              GenRank API v2 문서 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
            <a href="https://www.genrank.com/ko-kr/sources" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:text-stone-100 hover:underline">
              GenRank 전체 출처(인용) 순위 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
            <Link href="/design" className="inline-flex items-center gap-1 underline-offset-2 hover:text-stone-100 hover:underline">
              디자인 시스템 · 화면 스크린샷
            </Link>
            <span className="text-[11px] text-stone-500">© 2026 GEO Patch Studio · 데이터 저작권은 GenRank.com에 있습니다.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
