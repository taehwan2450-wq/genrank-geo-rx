"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EXAMPLE_PRESETS, type ExamplePreset } from "@/lib/examples";
import type { ApiErrorResponse, DiagnosisResponse } from "@/lib/types";
import CategoryPicker, { type SelectedCategory } from "./CategoryPicker";
import ResultView from "./ResultView";
import {
  AlertIcon,
  ArrowUpRightIcon,
  CheckIcon,
  ChartIcon,
  FileTextIcon,
  LoaderIcon,
  RadarIcon,
  ShareIcon,
  SparklesIcon,
  TargetIcon,
} from "./Icons";
import { SourceLink, cn } from "./ui";

const PHASES = [
  "업종 순위·6개 AI 매트릭스·인용 출처·동시 언급 그래프를 병렬로 불러오는 중…",
  "6개 AI 채널별 1위 대비 점유율과 빈틈 지수 계산 중…",
  "실제 AI 인용 도메인·URL과 경쟁사 인용 흐름 분석 중…",
  "오늘 바로 쓸 처방전과 복붙 템플릿 작성 중…",
];

const FEATURES = [
  {
    number: "01",
    title: "6개 AI 사각지대 진단",
    description: "ChatGPT · 네이버 AI 브리핑 · 네이버 AI탭 · Claude · Gemini · 구글 AI 개요별 1위 대비 내 점유율과 가장 먼저 뚫을 ‘빈틈 AI 채널’을 찾습니다.",
    icon: TargetIcon,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    number: "02",
    title: "실제 AI 인용 출처 X-Ray",
    description: "AI가 이 업종에서 실제로 긁어가는 9개 도메인 유형 비중과, 가장 많이 인용된 도메인·실제 Top URL을 보여줍니다.",
    icon: RadarIcon,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    number: "03",
    title: "오늘 바로 쓰는 처방전",
    description: "인용 데이터 기반 우선순위 액션 3가지와 원클릭 복사 가능한 FAQ·브랜드 소개글·비교형 답변 초안을 자동 생성합니다.",
    icon: FileTextIcon,
    color: "bg-amber-50 text-amber-600",
  },
  {
    number: "04",
    title: "진단 리포트 복사·공유",
    description: "전체 리포트를 텍스트·링크로 복사하거나 PDF로 저장해 팀·거래처와 바로 공유할 수 있습니다.",
    icon: ShareIcon,
    color: "bg-violet-50 text-violet-600",
  },
];

export default function DiagnosisApp() {
  const [selected, setSelected] = useState<SelectedCategory | null>(null);
  const [brand, setBrand] = useState("");
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeExampleKey, setActiveExampleKey] = useState<string | null>(null);

  const brandInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastAttemptRef = useRef<{ category: SelectedCategory; brand: string } | null>(null);
  const autoRanRef = useRef(false);

  const runDiagnosis = useCallback(
    async (category: SelectedCategory, brandName: string, options: { pushUrl?: boolean } = {}) => {
      const trimmed = brandName.trim();
      if (!category?.key) {
        setError("업종을 먼저 선택해 주세요.");
        return;
      }
      if (!trimmed) {
        setError("브랜드명을 입력해 주세요. 아직 순위에 없는 신규 브랜드도 진단할 수 있어요.");
        brandInputRef.current?.focus();
        return;
      }

      lastAttemptRef.current = { category, brand: trimmed };
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setLoadingPhase(0);
      setError(null);
      setResult(null);

      try {
        const response = await fetch(
          `/api/genrank/diagnose?category=${encodeURIComponent(category.key)}&brand=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const payload = (await response.json().catch(() => null)) as DiagnosisResponse | ApiErrorResponse | null;
        if (!response.ok || !payload || payload.ok !== true) {
          const message =
            payload && payload.ok === false
              ? payload.error
              : `진단에 실패했습니다 (HTTP ${response.status}). 잠시 후 다시 시도해 주세요.`;
          throw new Error(message);
        }

        setResult(payload);
        setSelected({
          key: payload.category.key,
          name_ko: payload.category.name,
          name_en: payload.category.nameEn,
          level: payload.category.level,
        });
        setBrand(payload.brand.input);

        if (options.pushUrl !== false) {
          const url = new URL(window.location.href);
          url.searchParams.set("category", payload.category.key);
          url.searchParams.set("brand", payload.brand.input);
          window.history.replaceState(null, "", url.toString());
        }

        window.setTimeout(() => {
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "진단 중 알 수 없는 오류가 발생했습니다.");
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
          abortRef.current = null;
        }
      }
    },
    [],
  );

  // 공유 링크(?category=&brand=)로 진입하면 자동으로 진단한다.
  useEffect(() => {
    if (autoRanRef.current) return;
    autoRanRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const categoryKey = params.get("category");
    const brandParam = params.get("brand");
    if (categoryKey && brandParam) {
      const timer = window.setTimeout(() => {
        const category: SelectedCategory = { key: categoryKey, name_ko: categoryKey };
        setSelected(category);
        setBrand(brandParam);
        const match = EXAMPLE_PRESETS.find((preset) => preset.key === categoryKey);
        if (match) setActiveExampleKey(match.key);
        void runDiagnosis(category, brandParam);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [runDiagnosis]);

  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => {
      setLoadingPhase((prev) => (prev + 1) % PHASES.length);
    }, 1300);
    return () => clearInterval(timer);
  }, [loading]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) {
      setError("업종을 먼저 선택해 주세요.");
      return;
    }
    if (!brand.trim()) {
      setError("브랜드명을 입력해 주세요. 아직 순위에 없는 신규 브랜드도 진단할 수 있어요.");
      brandInputRef.current?.focus();
      return;
    }
    setActiveExampleKey(null);
    void runDiagnosis(selected, brand);
  };

  const handleExample = (preset: ExamplePreset) => {
    if (loading) return;
    const category: SelectedCategory = { key: preset.key, name_ko: preset.label };
    setActiveExampleKey(preset.key);
    setSelected(category);
    setBrand(preset.brand);
    setError(null);
    void runDiagnosis(category, preset.brand);
  };

  const handleCategorySelect = (category: SelectedCategory) => {
    setSelected(category);
    setActiveExampleKey(null);
    setError(null);
  };

  const retry = () => {
    const last = lastAttemptRef.current;
    if (last) void runDiagnosis(last.category, last.brand);
  };

  return (
    <div className="min-h-screen text-slate-900">
      {/* Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="AI 1위 탈환 처방전 홈">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <TargetIcon className="h-5 w-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-black tracking-tight text-slate-900">GEO 처방전</span>
              <span className="hidden text-[10px] font-medium text-slate-400 sm:block">
                GenRank 공모전 개발 트랙 · 참가번호 0197
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-xs font-semibold text-slate-500">
            <a
              href="#how-it-works"
              className="hidden rounded-lg px-2.5 py-1.5 transition hover:bg-slate-100 hover:text-slate-800 md:inline-flex"
            >
              작동 방식
            </a>
            <a
              href="https://www.genrank.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              GenRank.com <ArrowUpRightIcon className="h-3 w-3" />
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        {/* Hero */}
        <section className="relative">
          <div className="pointer-events-none absolute -top-24 right-0 -z-10 h-72 w-72 rounded-full bg-indigo-200/40 blur-3xl" />
          <div className="pointer-events-none absolute left-1/3 top-10 -z-10 h-56 w-56 rounded-full bg-fuchsia-200/30 blur-3xl" />

          <div className="flex flex-col items-start gap-4 sm:items-center sm:text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700">
                <SparklesIcon className="h-3.5 w-3.5" /> GenRank 공개 API v2 · 한국어 인덱스 · 주간 업데이트
              </span>
              <SourceLink />
            </div>

            <h1 className="text-4xl font-black leading-[1.1] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              AI 1위 탈환{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
                처방전
              </span>
            </h1>
            <p className="max-w-2xl text-base font-medium leading-relaxed text-slate-600 sm:text-lg">
              AI가 우리 브랜드를 말하게 만드는 <span className="font-bold text-slate-900">GEO Action Plan</span>.
              <br className="hidden sm:block" /> 업종과 브랜드만 입력하면 6개 AI의 사각지대, 실제 인용 출처, 오늘 바로 쓸 처방전과
              복붙 템플릿까지 한 번에 나옵니다.
            </p>
          </div>

          {/* Search Card */}
          <div className="mx-auto mt-8 max-w-4xl">
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xl shadow-slate-900/[0.06] sm:p-5"
            >
              <div className="grid gap-3 md:grid-cols-[1.05fr_1fr_auto] md:items-end">
                <div className="relative z-20">
                  <label htmlFor="category-trigger" className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    ① 업종 선택
                  </label>
                  <CategoryPicker selected={selected} onSelect={handleCategorySelect} />
                </div>

                <div>
                  <label htmlFor="brand-input" className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    ② 내 브랜드 입력
                  </label>
                  <div className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
                    <SparklesIcon className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      id="brand-input"
                      ref={brandInputRef}
                      value={brand}
                      onChange={(event) => {
                        setBrand(event.target.value);
                      }}
                      maxLength={60}
                      placeholder="예: 미소플러스치과 (신규·미순위 브랜드도 OK)"
                      className="h-full w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={cn(
                    "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2",
                    loading && "cursor-wait opacity-70",
                  )}
                >
                  {loading ? <LoaderIcon className="h-4 w-4 animate-spin" /> : <RadarIcon className="h-4 w-4" />}
                  {loading ? "진단 중…" : "1위 탈환 처방 받기"}
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center sm:gap-3">
                <span className="shrink-0 text-[11px] font-extrabold text-slate-400">원클릭 예시</span>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLE_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      disabled={loading}
                      onClick={() => handleExample(preset)}
                      title={`${preset.label} — 샘플 브랜드 '${preset.brand}'로 바로 진단 (${preset.blurb})`}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition disabled:opacity-60",
                        activeExampleKey === preset.key
                          ? "border-indigo-400 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100"
                          : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700",
                      )}
                    >
                      <span aria-hidden>{preset.icon}</span>
                      {preset.label}
                      <span className="hidden font-medium text-slate-400 sm:inline">· {preset.brand}</span>
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
                예시 4개 업종은 {`GenRank API v2`} 실측 스냅샷(2026-12-21 캡처)으로 즉시 열리고, 그 외 업종·브랜드는 실시간 API로 진단합니다.
                {" "}GenRank 인덱스에 없는 신규 브랜드도 그대로 입력해 사각지대를 확인할 수 있습니다.
              </p>
            </form>
          </div>

          {/* Error */}
          {error && (
            <div className="mx-auto mt-4 max-w-4xl">
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 font-semibold">
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </p>
                <button
                  type="button"
                  onClick={retry}
                  className="shrink-0 self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 sm:self-auto"
                >
                  다시 시도
                </button>
              </div>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="mx-auto mt-6 max-w-4xl rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <LoaderIcon className="h-7 w-7 animate-spin" />
                </div>
                <p className="mt-4 text-base font-extrabold text-slate-900">AI 1위 탈환 처방전을 만들고 있어요</p>
                <p className="mt-1 text-xs text-slate-500">{selected?.name_ko} · {brand}</p>
              </div>
              <ul className="mx-auto mt-5 max-w-xl space-y-2">
                {PHASES.map((phase, index) => {
                  const state = index < loadingPhase ? "done" : index === loadingPhase ? "active" : "todo";
                  return (
                    <li
                      key={phase}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors",
                        state === "done" && "bg-emerald-50/70 text-emerald-700",
                        state === "active" && "bg-indigo-50 font-bold text-indigo-700",
                        state === "todo" && "text-slate-400",
                      )}
                    >
                      {state === "done" ? (
                        <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      ) : state === "active" ? (
                        <LoaderIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" />
                      ) : (
                        <span className="mt-1 ml-0.5 h-2 w-2 shrink-0 rounded-full bg-slate-200" />
                      )}
                      <span>{phase}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* Features (결과 없을 때) */}
        {!result && !loading && (
          <section id="how-it-works" className="mt-12 scroll-mt-24 sm:mt-16">
            <div className="mb-5 text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-indigo-500">What you get</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                단순 순위표가 아닌, <span className="text-indigo-600">실전 GEO 액션 플랜</span>
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.number} className="card p-5">
                    <div className={cn("flex h-10 w-10 items-center justify-center rounded-2xl", feature.color)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-[10px] font-extrabold tracking-[0.16em] text-slate-400">{feature.number}</p>
                    <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">{feature.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{feature.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ChartIcon className="h-3.5 w-3.5" /> 업종 {`622`}개 · 브랜드 5만+ GenRank 인덱스
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckIcon className="h-3.5 w-3.5" /> API 키는 서버에서만 사용 · 브라우저에 노출되지 않음
              </span>
              <span className="inline-flex items-center gap-1">
                <SparklesIcon className="h-3.5 w-3.5" /> 데이터 출처 표기: GenRank.com
              </span>
            </div>
          </section>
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

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                <TargetIcon className="h-4 w-4" />
              </span>
              <p className="text-sm font-black text-slate-900">AI 1위 탈환 처방전 (GEO Action Plan)</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              이 리포트는 GenRank.com 공개 API v2(한국어 인덱스)의 순위·6개 AI 언급 매트릭스·인용 출처·동시 언급 그래프를 서버에서
              분석해 자동 생성한 GEO 실행 플랜입니다. 예시 업종 스냅샷을 제외한 모든 진단은 실시간 API 조회 결과입니다.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              GenRank.com 공모전 개발 트랙 출품작 · 참가번호 0197 · 본 서비스는 GenRank.com 공식 사이트가 아닌 공모전 출품 웹앱입니다.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-xs text-slate-500">
            <a
              href="https://www.genrank.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-extrabold text-slate-800 underline decoration-indigo-300 underline-offset-4 hover:text-indigo-700"
            >
              출처: GenRank.com <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://www.genrank.com/api/v2/docs.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline-offset-2 hover:text-indigo-700 hover:underline"
            >
              GenRank API v2 문서 <ArrowUpRightIcon className="h-3 w-3" />
            </a>
            <span className="text-[11px] text-slate-400">
              © 2026 GEO Action Plan · 데이터 저작권은 GenRank.com에 있습니다.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
