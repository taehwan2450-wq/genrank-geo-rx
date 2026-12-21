"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LEVEL_LABELS } from "@/lib/labels";
import type { CategoriesApiResponse, CategorySlim } from "@/lib/types";
import { ArrowUpRightIcon, ChevronDownIcon, CloseIcon, LoaderIcon, SearchIcon } from "./Icons";
import { Pill, cn } from "./ui";

export type SelectedCategory = {
  key: string;
  name_ko: string;
  name_en?: string;
  level?: number;
};

export default function CategoryPicker({
  selected,
  onSelect,
}: {
  selected: SelectedCategory | null;
  onSelect: (category: SelectedCategory) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<CategorySlim[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(0);
  const [sourceNote, setSourceNote] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cacheRef = useRef<Map<string, { categories: CategorySlim[]; source: string }>>(new Map());
  const latestQueryRef = useRef("");

  const load = useCallback(async (rawQuery: string) => {
    const key = rawQuery.trim();
    latestQueryRef.current = key;
    const cached = cacheRef.current.get(key);
    if (cached) {
      setOptions(cached.categories);
      setHighlight(0);
      setSourceNote(cached.source === "snapshot" ? "저장된 목록" : null);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/genrank/categories${key ? `?q=${encodeURIComponent(key)}` : ""}`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as CategoriesApiResponse | { ok: false; error?: string } | null;
      if (!res.ok || !data || data.ok !== true) {
        throw new Error(data && data.ok === false ? data.error ?? "업종 목록을 불러오지 못했습니다." : "업종 목록을 불러오지 못했습니다.");
      }
      cacheRef.current.set(key, { categories: data.categories, source: data.source });
      // 더 최신 검색어가 이미 요청됐다면 뒤늦게 도착한 이전 응답은 버린다.
      if (latestQueryRef.current !== key) return;
      setOptions(data.categories);
      setHighlight(0);
      setSourceNote(data.source === "snapshot" ? "저장된 목록" : null);
    } catch (e) {
      if (latestQueryRef.current !== key) return;
      setError(e instanceof Error ? e.message : "업종 목록을 불러오지 못했습니다.");
    } finally {
      if (latestQueryRef.current === key) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      void load(query);
    }, query.trim() ? 180 : 0);
    return () => clearTimeout(timer);
  }, [open, query, load]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const openPanel = () => {
    setOpen(true);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const choose = (category: SelectedCategory) => {
    onSelect(category);
    setOpen(false);
    setQuery("");
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((prev) => Math.min(options.length - 1, prev + 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((prev) => Math.max(0, prev - 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const picked = options[highlight];
      if (picked) {
        choose({
          key: picked.key,
          name_ko: picked.name_ko,
          name_en: picked.name_en,
          level: picked.level,
        });
      }
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPanel())}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex h-12 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",
          open ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200 hover:border-orange-300",
        )}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-bold text-slate-900">{selected.name_ko}</span>
            {selected.level && (
              <span className="hidden shrink-0 rounded-md bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 sm:inline">
                {LEVEL_LABELS[selected.level] ?? ""}
              </span>
            )}
          </span>
        ) : (
          <span className="flex min-w-0 items-center gap-2 text-slate-400">
            <SearchIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">업종을 검색해 선택하세요</span>
          </span>
        )}
        <ChevronDownIcon className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10">
          <div className="border-b border-slate-100 p-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-orange-400 focus-within:bg-white">
              <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="업종명 검색 (예: 치과, 스터디카페, 프랜차이즈)"
                className="h-10 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                role="combobox"
                aria-expanded="true"
                aria-controls="category-listbox"
                aria-autocomplete="list"
              />
              {query && (
                <button
                  type="button"
                  aria-label="검색어 지우기"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-400">
              <span>{query.trim() ? `'${query.trim()}' 검색 결과` : "인기 업종 (질문·브랜드 수 기준)"}</span>
              {sourceNote && <span>{sourceNote}</span>}
            </div>
          </div>

          <div id="category-listbox" role="listbox" className="max-h-[22rem] overflow-y-auto p-1.5">
            {loading && options.length === 0 && (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                <LoaderIcon className="h-4 w-4 animate-spin" /> 업종 목록 불러오는 중…
              </div>
            )}
            {!loading && error && (
              <div className="px-3 py-6 text-center text-sm text-rose-600">
                {error}
                <button
                  type="button"
                  onClick={() => void load(query)}
                  className="ml-2 font-semibold underline underline-offset-2"
                >
                  다시 시도
                </button>
              </div>
            )}
            {!loading && !error && options.length === 0 && (
              <div className="px-3 py-8 text-center text-sm text-slate-500">
                일치하는 업종이 없습니다.
                <p className="mt-1 text-xs text-slate-400">다른 검색어로 찾아보거나, 아래 예시 업종을 눌러 보세요.</p>
              </div>
            )}
            {options.map((option, index) => (
              <button
                key={option.key}
                type="button"
                role="option"
                aria-selected={highlight === index}
                onMouseEnter={() => setHighlight(index)}
                onClick={() =>
                  choose({
                    key: option.key,
                    name_ko: option.name_ko,
                    name_en: option.name_en,
                    level: option.level,
                  })
                }
                className={cn(
                  "flex w-full flex-col gap-1 rounded-xl px-3 py-2.5 text-left transition",
                  highlight === index ? "bg-orange-50" : "hover:bg-slate-50",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-slate-900">{option.name_ko}</span>
                  <Pill className="bg-slate-100 text-slate-600 ring-slate-200">
                    {LEVEL_LABELS[option.level] ?? `${option.level}단계`}
                  </Pill>
                  <span className="ml-auto shrink-0 text-[11px] text-slate-400 tnum">
                    브랜드 {option.brands} · 질문 {option.questions}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-slate-500">
                    {option.leaders.length > 0 ? (
                      <>
                        1위 <span className="font-semibold text-slate-700">{option.leaders[0].name}</span>
                        {option.leaders[1] ? ` · 2위 ${option.leaders[1].name}` : ""}
                        {option.leaders[2] ? ` · 3위 ${option.leaders[2].name}` : ""}
                      </>
                    ) : (
                      option.name_en
                    )}
                  </span>
                  <ArrowUpRightIcon className="hidden h-3.5 w-3.5 shrink-0 text-orange-400 sm:block" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
