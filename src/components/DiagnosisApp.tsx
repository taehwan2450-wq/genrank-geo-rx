"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { EXAMPLE_PRESETS, findExamplePreset, type ExamplePreset } from "@/lib/examples";
import { MAKER, MAKER_OBSERVATIONS } from "@/lib/maker";
import type { ApiErrorResponse, PatchApiResponse } from "@/lib/types";
import type { WeeklyChangeSummary } from "@/lib/weekly";
import type { PlayCategory, PlayData } from "@/lib/play";
import type { QuizCard } from "@/lib/quiz";
import CategoryPicker, { type SelectedCategory } from "./CategoryPicker";
import PlayGround from "./PlayGround";
import RevisitBar from "./RevisitBar";
import ResultView from "./ResultView";
import { AlertIcon, ArrowUpRightIcon, CheckIcon, FileTextIcon, GlobeIcon, InfoIcon, LoaderIcon, TargetIcon, TrendingUpIcon } from "./Icons";
import { SourceLink, cn } from "./ui";
import { measurementWeek } from "@/lib/week";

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
    title: "일일 AI 인용 블라인드 문장 게임 & 친구 도전장 (첫 화면)",
    description:
      "2026-52주 실제 AI 답변 발췌와 미인용 홍보 문장을 섞은 3지선다. 고르면 인용 AI 채널·출처 도메인·근거 원문·지도 검색과 함께 내 감별 점수 카드(정답 수·무작위 추측 대비 상위 %)가 열리고, 친구에게 보낼 고정 도전장 주소(/play/…)와 결과 카드 PNG를 바로 복사·공유합니다. 연속 정답·최고 기록도 첫 화면 상태 바에 쌓입니다.",
  },
  {
    number: "02",
    title: "2026-52주 실측 역설 탐지기 (Live Anomaly Finder)",
    description:
      "rankings·matrix·entities/overview·questions/results·citations를 교차 연산해 무주공산·공식 사이트 실종·채널 불일치 역설 3종을 분자/분모·측정 주차·GenRank 원문 링크와 제시하고, 1위 브랜드를 네이버지도·카카오맵·구글 지도에서 바로 찾고 다음 측정 주차 재검사 .ics 일정으로 캘린더에 담습니다.",
  },
  {
    number: "03",
    title: "무주공산 질문 1문장 쟁탈전 (인용 쟁탈 실험실)",
    description:
      "퀴즈에서 고른 질문이나 1위가 빈 질문을 대상으로 문장 블록을 켜고 끄거나 고치면 같은 채점 엔진이 점수·질문 커버를 즉시 다시 계산합니다. JSON-LD·.md·.ics·공유 링크로 내보냅니다.",
  },
  {
    number: "04",
    title: "내 원고·URL 올려서 실험하기 (2차 서랍)",
    description:
      "업종·가게명·발행 직전 초안(선택: 홈페이지 URL)을 넣으면 100점 채점, 누락 질문 갭, 출처 유형 구조 갭, Before→After 원고 패치를 그대로 실행합니다.",
  },
  {
    number: "05",
    title: "원클릭 AI 인용 패치",
    description:
      "홈페이지 head에 붙일 JSON-LD(FAQPage + LocalBusiness/Service)와 네이버 블로그·티스토리용 구조화 원고를 바로 복사합니다.",
  },
  {
    number: "06",
    title: "실제 URL 크롤 검사 × GenRank 대조",
    description:
      "내 홈페이지 URL을 넣으면 서버가 실제 HTML을 크롤해 title·description·og:image·JSON-LD·FAQ·h1·img alt 등 13항목을 검사하고, 인용 도메인·GenRank 활성 질문과 대조합니다.",
  },
  {
    number: "07",
    title: "경쟁사 인용 역설계 · 교차 발견",
    description:
      "1위 경쟁사의 4주 포함률·인용 출처 스택·빈 질문을 1:1 대조표로 보여 주고, 교차 발견 5가지와 패치 전→후 시뮬레이션을 제공합니다.",
  },
];

const AUDIENCE = [
  {
    tag: "누가",
    title: "AI 검색에서 내가 왜 안 보이는지 궁금한 사람",
    body: "가게 소개글·FAQ·블로그를 쓰는 소상공인, 고객 홈페이지를 만드는 웹제작자, 마케터.",
  },
  {
    tag: "언제",
    title: "매일 아침 30초 — 오늘의 3지선다 한 문제",
    body: "첫 화면 상태 바에서 이번 주 새 문제·내 연속 정답·최고 기록·저장한 진단·지난주 대비를 보고, 한 문제 풀고 결과 카드를 친구에게 보냅니다. 새 측정 주차가 나오면 배지로 알려 다시 찾아옵니다.",
  },
  {
    tag: "기존 대비",
    title: "순위표 보기 → 실측 AI 답변을 맞추고 내 1문장으로 빼앗기",
    body: "순위만 보던 것을 실제 AI 답변 발췌·인용 도메인·채널 차이와 대조해 빠진 질문과 구조를 채운 JSON-LD·원고로 고칩니다.",
  },
];

const PRINCIPLES = [
  {
    title: "AI 답변은 실제로 인용한 도메인과 함께 읽어야 합니다",
    body: "그래서 퀴즈 정답도 채널·출처 도메인·근거 원문·GenRank 질문 링크와 함께 공개합니다.",
  },
  {
    title: "순위표가 아니라 응답 4종의 교차에서 역설이 나옵니다",
    body: "rankings·matrix·entities/overview·questions/results·citations를 맞대어 무주공산·외부 인용 편중·채널 불일치를 찾습니다.",
  },
  {
    title: "발행 전 마지막 3분은 내 1문장을 바꾸는 일입니다",
    body: "문장 블록을 켜고 끄면 같은 채점 엔진이 점수·질문 커버를 다시 계산하고, 복붙할 JSON-LD·원고 패치를 만들어 줍니다.",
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
  initialPlay,
  playCategories,
}: {
  latestWeek: LatestWeek | null;
  weeklySummary?: WeeklyChangeSummary | null;
  exampleSlot?: ReactNode;
  initialPlay: PlayData;
  playCategories: PlayCategory[];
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
  /** v8.1: 2차 서랍(내 원고·URL 실험실) — 퀴즈 아래로 스크롤하면 바로 이어서 쓸 수 있게 기본 열림 */
  const [editorOpen, setEditorOpen] = useState(true);
  /** v8: 퀴즈에서 고른 질문의 1문장 패치 도전 — 실험실 대상 질문 고정 + 결과로 스크롤 */
  const [challenge, setChallenge] = useState<{ slug: string; text: string } | null>(null);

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
      options: { pushUrl?: boolean; saveHistory?: boolean; preferredSlug?: string | null } = {},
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
        setChallenge(null);
        if (options.preferredSlug) {
          const hit = payload.diagnosis.questions.find((q) => q.slug === options.preferredSlug);
          setChallenge({ slug: options.preferredSlug, text: hit?.text ?? "" });
        }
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

  /** v8: 퀴즈 카드의 "이 질문의 내 1문장 패치 도전" — 예시 초안으로 채점하고 실험실에서 그 질문을 고정한다. */
  const handleChallenge = (card: QuizCard) => {
    if (loading) return;
    const preset = findExamplePreset(card.categoryKey);
    setEditorOpen(true);
    if (!preset) {
      setError("이 업종은 아직 예시 초안이 없어 2차 서랍에서 직접 초안을 넣어 주세요.");
      return;
    }
    const category: SelectedCategory = { key: preset.key, name_ko: preset.label };
    setActiveExampleKey(preset.key);
    setSelected(category);
    setBrand(preset.brand);
    setDraft(preset.draft);
    setSiteUrl("");
    setError(null);
    void runPatch(category, preset.brand, preset.draft, "", { pushUrl: false, saveHistory: true, preferredSlug: card.questionSlug });
  };

  // 퀴즈 "1문장 패치 도전" 결과가 도착하면 실험실(#hijack-lab)로 이동한다.
  useEffect(() => {
    if (!result || !challenge) return;
    const timer = window.setTimeout(() => {
      document.getElementById("hijack-lab")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [result, challenge]);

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
  const newerWeekLabel = latestWeekStart ? measurementWeek(latestWeekStart)?.isoLabel ?? latestWeekStart : null;

  return (
    <div className="min-h-screen text-stone-900">
      {/* Header: 잉크 바 */}
      <header className="no-print sticky top-0 z-30 border-b border-stone-900 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEO Patch Studio 홈">
            <span className="flex h-8 w-8 items-center justify-center border border-stone-100/60 font-mono text-[11px] font-black tracking-tight text-stone-100">
              GP
            </span>
            <span className="leading-tight">
              <span className="display-serif block text-[15px] font-black tracking-tight text-stone-50">GEO Patch Studio</span>
              <span className="hidden text-[10px] font-medium text-stone-400 lg:block">
                일일 AI 인용 문장 게임 &amp; 도전장 · GenRank 공모전 0197
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center justify-end gap-1.5 text-xs font-semibold text-stone-300">
            {weekChip && (
              <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-600 px-2.5 py-1 text-[10px] font-extrabold text-stone-100 sm:inline-flex sm:text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                <span className="hidden xl:inline">GenRank </span>측정 주차 {latestWeek?.isoLabel ?? weekChip}
              </span>
            )}
            {weeklySummary && (
              <span
                className="hidden whitespace-nowrap border border-stone-700 px-2 py-1 font-mono text-[10px] font-bold text-stone-300 xl:inline-flex"
                title={weeklySummary.detailLine}
              >
                전주 대비 ▲{weeklySummary.risers} ▼{weeklySummary.fallers}
              </span>
            )}
            <a href="#anomaly-finder" className="hidden whitespace-nowrap rounded px-2.5 py-1.5 transition hover:bg-stone-800 md:inline-flex">
              역설 탐지기
            </a>
            <a href="#editor-drawer" className="hidden whitespace-nowrap rounded px-2.5 py-1.5 transition hover:bg-stone-800 lg:inline-flex">
              내 초안 실험
            </a>
            <a href="#how-it-works" className="hidden whitespace-nowrap rounded px-2.5 py-1.5 transition hover:bg-stone-800 md:inline-flex">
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

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-3 sm:px-6 sm:pt-6">
        {/* v9: 첫 화면 최상단 — 내 기록 상태 바 (이번 주 새 문제 · 연속 정답 · 최고 기록 · 저장한 진단 · 지난주 대비 + 새 측정 주차 배지) */}
        <div className="mb-3 sm:mb-4">
          <RevisitBar
            weekLabel={latestWeek?.isoLabel ?? "2026-52주"}
            weekStart={latestWeekStart}
            quizTotal={initialPlay.totalQuizCards ?? initialPlay.quiz.length}
            historyCount={history.length}
            historyReady={historyReady}
            weekly={
              weeklySummary
                ? { previousLabel: weeklySummary.previousLabel, risers: weeklySummary.risers, fallers: weeklySummary.fallers, scope: weeklySummary.scope }
                : null
            }
            newerWeek={
              newerWeekEntry
                ? { brand: newerWeekEntry.brand, fromWeekLabel: newerWeekEntry.weekLabel, weekLabel: newerWeekLabel ?? latestWeekStart ?? "" }
                : null
            }
            onRecheckNewer={() => {
              if (newerWeekEntry) recheckEntry(newerWeekEntry);
            }}
          />
        </div>

        {/* Hero — H1 한 줄 + 짧은 부제 1줄만 */}
        <section className="paper-grid">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center border border-stone-900 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-stone-900 sm:tracking-[0.12em]">
              {latestWeek ? latestWeek.isoLabel : "2026-52주"} 실측 · 일일 AI 인용 문장 게임
            </span>
            <span className="hidden items-center border border-stone-400 px-2 py-0.5 font-mono text-[10px] font-bold text-stone-600 sm:inline-flex">
              GenRank 공모전 개발 트랙 0197
            </span>
            <span className="hidden sm:inline-flex">
              <SourceLink />
            </span>
          </div>
          <h1 className="display-serif mt-1.5 text-[1.8rem] font-black leading-[1.1] tracking-tight text-stone-950 sm:mt-2.5 sm:text-[2.85rem]">
            AI가 <span className="text-orange-700">실제로 인용한 문장</span>, 맞혀 보세요
          </h1>
          <p className="mt-1.5 max-w-3xl break-keep text-[13px] font-bold leading-snug text-stone-800 sm:text-[14.5px]">
            월요일 아침 AI에 내 가게가 안 보여 답답한 <span className="text-orange-700">소상공인·마케터</span>가 30초 만에 푸는 <span className="text-orange-700">일일 블라인드 AI 인용 문장 게임</span> — 풀면 결과 카드가 도전장이 됩니다.
          </p>
        </section>

        {/* 1차 탭 — 바로 플레이: AI 인용 블라인드 퀴즈 + 2026-52주 실측 역설 탐지기 (v8 첫 화면 정체성) */}
        <div className="mt-3 sm:mt-4">
          <PlayGround initial={initialPlay} categories={playCategories} onChallenge={handleChallenge} />
        </div>

        {/* 다음 할 일 — 퀴즈를 본 뒤 바로 이어서 할 행동을 한 줄로 보여 준다 */}
        {!result && !loading && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border border-stone-900 bg-[#fbf9f3] px-3.5 py-2.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-orange-700">다음 할 일</p>
            <button
              type="button"
              id="cta-open-editor"
              onClick={() => {
                setEditorOpen(true);
                window.setTimeout(() => document.getElementById("editor-drawer")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
              }}
              className="inline-flex items-center gap-1.5 rounded bg-orange-700 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-orange-800"
            >
              ① 내 초안·URL 넣고 100점 채점 + 패치 받기 ↓
            </button>
            <button
              type="button"
              id="cta-example-patch"
              onClick={() => handleExample(EXAMPLE_PRESETS[0])}
              className="inline-flex items-center gap-1.5 rounded border border-stone-900 bg-white px-3.5 py-2 text-xs font-extrabold text-stone-900 transition hover:bg-stone-100"
            >
              ② 치과 예시 초안으로 바로 패치 받기 →
            </button>
          </div>
        )}

        {/* 2차 탭/서랍 — 내 원고·URL 올려서 실험하기 (기존 채점·패치·크롤·JSON-LD 엔진 그대로 유지) */}
        <section id="editor-drawer" className="mt-10 scroll-mt-20 sm:mt-12">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-stone-900 pb-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">2차 탭 · 내 원고·URL 실험실</p>
              <h2 className="display-serif mt-1 text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
                내 원고·URL 올려서 실험하기 <span className="text-orange-700">— 채점·패치 받기</span>
              </h2>
            </div>
            <button
              type="button"
              id="toggle-editor"
              aria-expanded={editorOpen}
              aria-controls="editor-body"
              onClick={() => setEditorOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded border border-stone-900 bg-stone-900 px-3.5 py-2 text-xs font-extrabold text-stone-50 transition hover:bg-orange-800"
            >
              {editorOpen ? "서랍 접기" : "열어서 내 초안 넣기"}
            </button>
          </div>
          <p className="mt-1.5 max-w-3xl break-keep text-[11.5px] leading-relaxed text-stone-600">
            업종·가게명·발행 직전 초안(선택: 홈페이지 URL)을 넣고 아래 버튼을 누르면 <b className="text-stone-800">100점 채점 → 누락 질문 갭 → JSON-LD·원고 패치 → 전→후 시뮬레이션 → 실제 URL 크롤 검사 13항목</b>이 바로 이어집니다. 빈 결과·느린 응답(6초 안내·28초 자동 취소)·API 오류는 각 영역의 안내 배너와 ‘다시 시도’ 버튼으로 표시합니다.
          </p>
          {editorOpen && (
          <div id="editor-body" className="mx-auto mt-4 max-w-4xl">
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
          )}
        </section>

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

        {/* 실제 예시 결과 미리보기 (서버 렌더) */}
        {!result && !loading && exampleSlot}

        {/* Features (결과 없을 때) */}
        {!result && !loading && (
          <section id="how-it-works" className="mt-12 scroll-mt-24 sm:mt-16">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-stone-900 pb-2">
              <h2 className="display-serif text-2xl font-black tracking-tight text-stone-950 sm:text-3xl">
                첫 화면은 <span className="text-orange-700">실측 퀴즈</span>, 끝은 <span className="text-orange-700">발행 전 패치</span>입니다
              </h2>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500">How it works · 01–07</p>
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
              {challenge && (
                <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 border border-orange-700 bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-900">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-orange-700">퀴즈 → 1문장 패치 도전</span>
                  <span>질문 “{challenge.text}”을(를) 실험실 대상으로 고정했습니다. 아래 실험실에서 블록을 켜 보세요.</span>
                </div>
              )}
              <ResultView data={result} preferredSlug={challenge?.slug ?? null} />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t-2 border-stone-900 bg-stone-900 text-stone-300">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center border border-stone-500 font-mono text-[10px] font-black text-stone-100">GP</span>
              <p className="display-serif text-sm font-black text-stone-50">GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 &amp; 도전장</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone-400">
              GenRank.com 공개 API v2(한국어 인덱스)의 2026-52주 실측 데이터로 AI가 실제로 인용한 문장을 맞히는 블라인드 퀴즈와 무주공산·외부 인용 편중·채널 불일치 역설을 보여 주고,
              발행 직전 초안을 채점해 JSON-LD(FAQPage + LocalBusiness/Service)·구조화 원고 패치·패치 전/후 시뮬레이션을 자동 생성합니다.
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
