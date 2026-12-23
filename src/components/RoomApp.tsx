"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import RoomCanvas from "./RoomCanvas";
import { SpecSourceTable } from "./SpecSourceTable";
import type { RoomCatalog } from "@/lib/catalog";
import {
  buildDiscovery,
  deltaText,
  fmt1,
  roomLabel,
  type DiscoveryAlt,
  type DiscoveryResult,
  type PresetFitStat,
} from "@/lib/discover";
import {
  CATEGORIES,
  CATEGORY_BY_KEY,
  DEFAULT_PRESET,
  HINGE_LABEL,
  ITEM_BY_SLUG,
  PRESETS,
  PRESET_ORDER,
  SITE_URL,
  SWING_LABEL,
  WALL_LABEL,
  itemPath,
  roomFromPreset,
  type Hinge,
  type RoomConfig,
  type Swing,
  type Wall,
} from "@/lib/catalog-specs";
import {
  clamp,
  clampDoorPos,
  evaluateRoom,
  findFreeSpot,
  type PlacedItem,
} from "@/lib/geometry";
import {
  buildChecklist,
  buildIcs,
  copyText,
  decodeShareParams,
  defaultIcsDate,
  downloadBlob,
  encodeShareParams,
  exportSvgToPng,
  placedFromSeed,
  rotatedSize,
} from "@/lib/room-state";
import { dDayLabel, kstTodayYmd, measurementWeek, nextMeasurementWeek } from "@/lib/week";

const WALLS: Wall[] = ["top", "bottom", "left", "right"];
const SAVED_KEY = "roomfit-saved-v1";

interface SavedLayout {
  id: string;
  name: string;
  savedAt: string;
  verdict: string;
  room: RoomConfig;
  placed: PlacedItem[];
  /** 저장 시점의 GenRank 측정 주차 — 재방문 시 주차 비교 배지의 실제 근거 */
  weekStart?: string;
  weekIso?: string;
  /** 저장 시점 배치 가전의 GenRank 순위 (slug → rank) */
  ranks?: Record<string, number>;
}

function loadSavedLayouts(): SavedLayout[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return (arr as SavedLayout[]).filter((x) => x && typeof x.id === "string" && x.room && Array.isArray(x.placed)).slice(0, 5);
  } catch {
    return [];
  }
}

export interface RoomAppProps {
  catalog: RoomCatalog;
  presetStats: PresetFitStat[];
  presetId?: string;
  initialCategory?: string;
  initialSlug?: string | null;
  /** /item/... 페이지에서 해당 물건을 미리 선택 */
  initialSelected?: boolean;
}

function lineLen(room: RoomConfig, wall: Wall): number {
  return wall === "top" || wall === "bottom" ? room.w : room.h;
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

function initialPlaced(presetId: string | undefined, initialSlug: string | null | undefined): { room: RoomConfig; placed: PlacedItem[]; slug: string | null } {
  const preset = PRESETS[presetId ?? DEFAULT_PRESET] ?? PRESETS[DEFAULT_PRESET];
  const room0 = roomFromPreset(preset);
  let placed = placedFromSeed(preset.placed);
  let selected: string | null = null;
  if (initialSlug && ITEM_BY_SLUG[initialSlug] && !placed.some((p) => p.slug === initialSlug)) {
    const spec = ITEM_BY_SLUG[initialSlug];
    const spot = findFreeSpot(room0, placed, spec.w, spec.d);
    placed = [...placed, { slug: spec.slug, x: spot.x, y: spot.y, rot: 0, w: spec.w, d: spec.d }];
    selected = spec.slug;
  } else if (initialSlug && ITEM_BY_SLUG[initialSlug]) {
    selected = initialSlug;
  }
  return { room: room0, placed, slug: selected };
}

export default function RoomApp({ catalog, presetStats, presetId, initialCategory, initialSlug }: RoomAppProps) {
  const init = useMemo(() => initialPlaced(presetId, initialSlug), [presetId, initialSlug]);
  const [room, setRoom] = useState<RoomConfig>(init.room);
  const [placed, setPlaced] = useState<PlacedItem[]>(init.placed);
  const [selected, setSelected] = useState<string | null>(init.slug);
  const [activePreset, setActivePreset] = useState<string>(presetId && PRESETS[presetId] ? presetId : "custom");
  const [activeCat, setActiveCat] = useState<string>(
    initialCategory && CATEGORY_BY_KEY[initialCategory] ? initialCategory : CATEGORIES[0].key,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [icsDate, setIcsDate] = useState<string>(() => defaultIcsDate());
  const [restoredFromLink, setRestoredFromLink] = useState(false);
  const [saved, setSaved] = useState<SavedLayout[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const msgTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 공유 URL 로 복원 (?w=&h=&...&i=slug,x,y,rot,w,d;...) + 저장한 배치 불러오기
  useEffect(() => {
    const decoded = decodeShareParams(window.location.search);
    const id = requestAnimationFrame(() => {
      const stored = loadSavedLayouts();
      if (stored.length) setSaved(stored);
      if (decoded) {
        setRoom(decoded.room);
        setPlaced(decoded.placed);
        setSelected(null);
        setActivePreset("custom");
        setRestoredFromLink(true);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    return () => {
      if (msgTimer.current) clearTimeout(msgTimer.current);
    };
  }, []);

  const flash = useCallback((text: string) => {
    setMessage(text);
    if (msgTimer.current) clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMessage(null), 3200);
  }, []);

  const fit = useMemo(() => evaluateRoom(room, placed), [room, placed]);
  const names = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [slug, item] of Object.entries(catalog.bySlug)) map[slug] = item.shortName;
    for (const spec of Object.values(ITEM_BY_SLUG)) if (!map[spec.slug]) map[spec.slug] = spec.shortName;
    return map;
  }, [catalog]);

  const shareQuery = useMemo(() => encodeShareParams(room, placed), [room, placed]);
  const shareUrl = `${SITE_URL}/?${shareQuery}`;

  /* ───────── v13.2 GenRank 데이터 발굴 (SSR + 배치 실시간 갱신) ───────── */
  const discovery: DiscoveryResult = useMemo(
    () => buildDiscovery(room, placed, fit, catalog, presetStats),
    [room, placed, fit, catalog, presetStats],
  );

  /* ───────── 재방문 주차 비교: 저장한 방(최대 5개) vs 현재 주차 ───────── */
  const latestSaved = saved[0] ?? null;
  const revisitCompare = useMemo(() => {
    if (!latestSaved) return null;
    const savedWeekIso =
      latestSaved.weekIso ?? (latestSaved.weekStart ? measurementWeek(latestSaved.weekStart)?.isoLabel ?? latestSaved.weekStart : "이전 방문");
    const changes: { slug: string; name: string; from: number; to: number; delta: number }[] = [];
    let netSteps = 0;
    for (const [slug, oldRank] of Object.entries(latestSaved.ranks ?? {})) {
      const cur = catalog.bySlug[slug];
      if (!cur || !Number.isFinite(oldRank)) continue;
      if (cur.rank !== oldRank) {
        const d = oldRank - cur.rank;
        netSteps += d;
        changes.push({ slug, name: cur.shortName, from: oldRank, to: cur.rank, delta: d });
      }
    }
    const sameWeek = Boolean(latestSaved.weekStart) && latestSaved.weekStart === catalog.weekStart;
    return {
      savedWeekIso,
      roomLabel: roomLabel(latestSaved.room),
      changed: changes.length,
      netSteps,
      changes,
      sameWeek,
      layoutName: latestSaved.name,
    };
  }, [latestSaved, catalog]);

  const nextWeek = useMemo(() => nextMeasurementWeek(catalog.weekStart), [catalog.weekStart]);
  const todayYmd = kstTodayYmd();

  /* ───────── 방 설정 핸들러 ───────── */
  const applyPreset = (id: string) => {
    const p = PRESETS[id];
    if (!p) return;
    setRoom(roomFromPreset(p));
    setPlaced(placedFromSeed(p.placed));
    setSelected(null);
    setActivePreset(id);
    setRestoredFromLink(false);
  };

  const updateDimension = (which: "w" | "h", value: number) => {
    if (!Number.isFinite(value)) return;
    const v = clamp(Math.round(value), 150, 1000);
    setRoom((r0) => {
      if (r0[which] === v) return r0;
      const next: RoomConfig = { ...r0, [which]: v };
      next.door = { ...r0.door };
      const dl = lineLen(next, next.door.wall);
      const half = next.door.width / 2;
      next.door.pos = clamp(next.door.pos, half, Math.max(half, dl - half));
      if (next.window) {
        const wl = lineLen(next, next.window.wall);
        const wh = next.window.width / 2;
        next.window = { ...next.window, pos: clamp(next.window.pos, wh, Math.max(wh, wl - wh)) };
      }
      if (next.outlet) {
        const ol = lineLen(next, next.outlet.wall);
        next.outlet = { ...next.outlet, pos: clamp(next.outlet.pos, 8, Math.max(8, ol - 8)) };
      }
      return next;
    });
    setPlaced((ps) => ps.map((p) => ({ ...p, x: clamp(p.x, 0, Math.max(0, v - p.w)) })));
    setActivePreset("custom");
  };

  const setDoorWall = (wall: Wall) => {
    setRoom((r0) => {
      const l = lineLen({ ...r0, door: { ...r0.door, wall } }, wall);
      return { ...r0, door: { ...r0.door, wall, pos: Math.round(l / 2) } };
    });
    setActivePreset("custom");
  };
  const setDoorField = <K extends keyof RoomConfig["door"]>(key: K, value: RoomConfig["door"][K]) => {
    setRoom((r0) => ({ ...r0, door: { ...r0.door, [key]: value } }));
    setActivePreset("custom");
  };
  const setWindowWall = (raw: string) => {
    setRoom((r0) => {
      if (raw === "none") return { ...r0, window: null };
      const wall = raw as Wall;
      const l = lineLen(r0, wall);
      const width = Math.min(r0.window?.width ?? 150, l);
      const pos = Math.round(l / 2);
      return { ...r0, window: { wall, pos, width } };
    });
    setActivePreset("custom");
  };
  const setOutletWall = (raw: string) => {
    setRoom((r0) => {
      if (raw === "none") return { ...r0, outlet: null };
      const wall = raw as Wall;
      return { ...r0, outlet: { wall, pos: Math.round(lineLen(r0, wall) / 2) } };
    });
    setActivePreset("custom");
  };

  /* ───────── 물건 조작 ───────── */
  const toggleItem = (slug: string) => {
    if (placed.some((p) => p.slug === slug)) {
      setPlaced((ps) => ps.filter((p) => p.slug !== slug));
      if (selected === slug) setSelected(null);
      return;
    }
    const spec = ITEM_BY_SLUG[slug];
    if (!spec) return;
    const spot = findFreeSpot(room, placed, spec.w, spec.d);
    setPlaced((ps) => [...ps, { slug, x: spot.x, y: spot.y, rot: 0, w: spec.w, d: spec.d }]);
    setSelected(slug);
  };

  const removeItem = (slug: string) => {
    setPlaced((ps) => ps.filter((p) => p.slug !== slug));
    if (selected === slug) setSelected(null);
  };

  const rotateItem = (slug: string) => {
    setPlaced((ps) =>
      ps.map((p) => {
        if (p.slug !== slug) return p;
        const nw = p.d;
        const nd = p.w;
        return {
          ...p,
          rot: (p.rot + 90) % 360,
          w: nw,
          d: nd,
          x: clamp(p.x, 0, Math.max(0, room.w - nw)),
          y: clamp(p.y, 0, Math.max(0, room.h - nd)),
        };
      }),
    );
  };

  const resetSize = (slug: string) => {
    const rs = rotatedSize(slug, placed.find((p) => p.slug === slug)?.rot ?? 0);
    setPlaced((ps) =>
      ps.map((p) =>
        p.slug === slug
          ? { ...p, w: rs.w, d: rs.d, x: clamp(p.x, 0, Math.max(0, room.w - rs.w)), y: clamp(p.y, 0, Math.max(0, room.h - rs.d)) }
          : p,
      ),
    );
  };

  const editSize = (slug: string, which: "w" | "d", value: number) => {
    if (!Number.isFinite(value)) return;
    const v = clamp(Math.round(value * 2) / 2, 5, Math.max(5, which === "w" ? room.w : room.h));
    setPlaced((ps) =>
      ps.map((p) => {
        if (p.slug !== slug) return p;
        const next = { ...p, [which]: v };
        next.x = clamp(p.x, 0, Math.max(0, room.w - next.w));
        next.y = clamp(p.y, 0, Math.max(0, room.h - next.d));
        return next;
      }),
    );
  };

  const moveItem = useCallback((slug: string, x: number, y: number) => {
    setPlaced((ps) => ps.map((p) => (p.slug === slug ? { ...p, x, y } : p)));
  }, []);

  /* ───────── 바로 할 일 ───────── */
  const handleShare = async () => {
    const url = `${window.location.origin}/?${shareQuery}`;
    const ok = await copyText(url);
    flash(ok ? "공유 링크를 복사했습니다 — 카톡·동거인·집주인에게 그대로 보내세요." : "링크를 복사하지 못했습니다. 오른쪽 링크 상자를 길게 눌러 복사하세요.");
  };

  const handlePng = async () => {
    const svg = svgRef.current;
    if (!svg) {
      flash("도면을 찾지 못했습니다.");
      return;
    }
    const ok = await exportSvgToPng(svg, `room-plan-${room.w}x${room.h}.png`);
    flash(ok ? `도면 PNG를 저장했습니다 (room-plan-${room.w}x${room.h}.png).` : "PNG 저장에 실패했습니다.");
  };

  const handleChecklist = async () => {
    const text = buildChecklist(clampDoorPos(room), placed, fit, names);
    const ok = await copyText(text);
    flash(ok ? "구매 전 실측 체크리스트를 복사했습니다." : "체크리스트를 복사하지 못했습니다.");
  };

  const handleIcs = () => {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(icsDate) ? icsDate : defaultIcsDate();
    const summary = `내 원룸 실측 리마인더 — 구매 전 ${room.w}×${room.h}cm 도면 재확인 (이사 전 D-7)`;
    const description = `판정: ${fit.verdictLabel}. 최소 통로 ${fit.corridor.width}cm · 바닥 점유율 ${fit.areaPct}% · 현관문 ${room.door.width}cm. 현관문 통과 폭·엘리베이터 문 폭·냉장고 문 열림 ${ITEM_BY_SLUG["lg-b182w13"].frontClear}cm 여유를 줄자로 재세요. GenRank ${catalog.weekIso} 기준 · 출처: GenRank.com`;
    const ics = buildIcs(date, summary, description);
    downloadBlob(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `room-fit-reminder-${date.replace(/-/g, "")}.ics`);
    flash(`.ics 리마인더를 저장했습니다 (${date} 오전 10:00 · 30분 전 알림).`);
  };

  /* 매주 월요일 새 GenRank 주차 측정 확인용 .ics — 재방문 루프 직관화 */
  const handleWeeklyIcs = () => {
    const target = nextWeek?.basisDate ?? icsDate;
    const weekInfo = nextWeek ? `${nextWeek.isoLabel} (${nextWeek.basisDate} 기준)` : "다음 주";
    const summary = `매주 월요일 — GenRank 새 주차 AI 추천 순위 재확인 (이사 전 D-7) · 내 원룸 ${room.w}×${room.h}cm`;
    const description = `저장한 방 ${roomLabel(room)} ${room.w}×${room.h}cm · 현재 ${catalog.weekIso} 기준 · 다음 주 ${weekInfo} 새 측정이 발표되면 이 화면(${SITE_URL})에서 배치 가전 순위 변동과 대체 모델을 다시 확인하세요. 판정: ${fit.verdictLabel} · 출처: GenRank.com`;
    const ics = buildIcs(target, summary, description);
    downloadBlob(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `room-weekly-check-${target.replace(/-/g, "")}.ics`);
    flash(`매주 월요일 확인 .ics를 저장했습니다 (${target} 오전 10:00 · 30분 전 알림 · 다음 ${weekInfo}).`);
  };

  /* ───────── localStorage 배치 저장(다시 찾아올 이유) ───────── */
  const saveLayout = () => {
    const ranks: Record<string, number> = {};
    for (const p of placed) {
      const c = catalog.bySlug[p.slug];
      if (c) ranks[p.slug] = c.rank;
    }
    const entry: SavedLayout = {
      id: `${Date.now()}`,
      name: `${roomLabel(room)} ${room.w}×${room.h}cm · ${placed.length}개 놓음 · ${fit.verdictLabel}`,
      savedAt: new Date().toISOString(),
      verdict: fit.verdictLabel,
      room,
      placed,
      weekStart: catalog.weekStart,
      weekIso: catalog.weekIso,
      ranks,
    };
    const next = [entry, ...saved].slice(0, 5);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // storage may be unavailable
    }
    flash(
      `이 방 크기(${roomLabel(room)} ${room.w}×${room.h}cm)와 현재 주차(${catalog.weekIso})를 기억했습니다 — 다음 주 새 GenRank 측정 때 순위 변동을 이 화면에서 자동 비교합니다.`,
    );
  };

  /* 1클릭 대체 모델 교체 — 같은 카테고리에서 이 방에 통과하는 GenRank 대안으로 */
  const swapToAlt = (alt: DiscoveryAlt) => {
    const others = placed.filter((p) => p.slug !== alt.fromSlug);
    setPlaced([...others, alt.placement]);
    setSelected(alt.toSlug);
    flash(
      `대체 모델로 바꿨습니다: ${alt.fromName} #${alt.fromRank} → ${alt.toName} #${alt.toRank} (${deltaText(alt.toDelta)}) — 이 방에 통과하는 자리로 자동 배치했습니다.`,
    );
  };
  const loadLayout = (entry: SavedLayout) => {
    setRoom(entry.room);
    setPlaced(entry.placed);
    setSelected(null);
    setActivePreset("custom");
    setRestoredFromLink(false);
    flash(`저장한 배치를 불러왔습니다 (${entry.name}).`);
  };
  const deleteLayout = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  /* ───────── 화면 계산 ───────── */
  const selectedItem = selected ? catalog.bySlug[selected] : null;
  const selectedPlaced = selected ? placed.find((p) => p.slug === selected) : null;
  const issueCount = fit.errors.length + fit.warns.length;
  const topIssue = fit.errors[0] ?? fit.warns[0] ?? null;
  const summaryLine =
    fit.verdict === "pass"
      ? "현관에서 방 중앙까지 60cm 통로가 확보되고, 문 열림·창문·콘센트 간섭이 없습니다."
      : topIssue
        ? `${topIssue.message}${issueCount > 1 ? ` 외 ${issueCount - 1}건` : ""}`
        : "";
  const topPlaced = placed
    .map((p) => catalog.bySlug[p.slug])
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .sort((a, b) => a.rank - b.rank)[0];
  const verdictColor = fit.verdict === "pass" ? "#0F6E6E" : fit.verdict === "warn" ? "#8A5A00" : "#C4342D";
  const verdictBg = fit.verdict === "pass" ? "#E7F1EF" : fit.verdict === "warn" ? "#F6EEDC" : "#F7E3E0";

  const handleQuickSwap = () => {
    const alt = discovery.alternatives[0];
    if (alt) swapToAlt(alt);
    else flash("지금은 교체할 불가/주의 물건이 없습니다 — 판정 통과 상태입니다.");
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#181A1B]">
      <SiteHeader />

      <main className="mx-auto max-w-[1500px] px-3 pb-14 pt-1.5 sm:px-5 sm:pt-3">
        {/* ── 제목 블록 (모바일 첫 화면: 제목 + 출처: GenRank.com + 핵심 발견 1줄 + 도면 + 도장) ── */}
        <section className="border-b-2 border-[#181A1B] pb-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6A63]">
            <span className="border border-[#181A1B] bg-[#181A1B] px-1.5 py-0.5 text-[#F7F5EF]">ROOM FIT · 2D PLAN</span>
            <span>{catalog.weekIso}</span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#181A1B]">출처: GenRank.com</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span data-testid="data-source" data-source={catalog.source}>
              {catalog.sourceLabel} ({catalog.liveCategories}/{catalog.totalCategories})
            </span>
          </div>
          <h1 className="mt-1 break-keep text-[22px] font-black leading-[1.05] tracking-[-0.03em] sm:text-[34px] lg:text-[40px]">
            내 원룸에 진짜 들어가?
          </h1>
          <p className="mt-0.5 hidden break-keep text-[12.5px] leading-snug text-[#3A3A36] sm:block sm:text-[14px]">
            AI 추천 가전·가구를 <strong>내 방 치수·현관문 위치</strong>에 놓아 보고 <strong>문 열림 90° 간섭 · 60cm 통로 · 창문·콘센트 가림</strong>을 10초 만에 판정합니다.
            <span className="text-[#6B6A63]"> 첫 자취·이사 결제 직전 밤에 쓰는 도면 판정기.</span>
          </p>
        </section>

        {catalog.notice ? (
          <div
            data-testid="api-notice"
            role="status"
            className="mt-2 border border-[#8A5A00] bg-[#F6EEDC] px-3 py-2 text-[12px] font-medium leading-snug text-[#5E3E00]"
          >
            <strong className="font-mono text-[10px] font-black uppercase tracking-[0.08em]">API 안내</strong> — {catalog.notice}
          </div>
        ) : null}

        {/* ── 재방문 루프: 1줄 상태 바 (현재 주차 + 다음 측정 D-day + 저장한 방 자동 비교) ── */}
        <section
          data-testid="revisit-bar"
          className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 border border-[#181A1B]/25 bg-[#FFFDF8] px-2 py-1 font-mono text-[10px] leading-tight text-[#3A3A36] sm:mt-1.5"
        >
          <span className="font-black text-[#0F6E6E]">재방문 체크</span>
          <span data-testid="revisit-week">
            {catalog.weekIso}
            <span className="hidden sm:inline"> 측정</span> · 다음{" "}
            <span className="hidden sm:inline">
              {nextWeek ? `${nextWeek.isoLabel} (${nextWeek.basisDate} 기준) ${dDayLabel(nextWeek.basisDate, todayYmd)}` : "주간 측정"}
            </span>
            <span className="sm:hidden">{nextWeek ? `${nextWeek.isoLabel} ${dDayLabel(nextWeek.basisDate, todayYmd)}` : "주간"}</span>
          </span>
          {revisitCompare ? (
            <>
              <span aria-hidden="true" className="text-[#6B6A63]">
                |
              </span>
              <span data-testid="revisit-badge" data-changed={revisitCompare.changed} className="break-keep font-bold text-[#181A1B]">
                저장한 {revisitCompare.roomLabel} · 지난 방문({revisitCompare.savedWeekIso}) 대비 배치 가전 AI 순위 변동 {revisitCompare.changed}건
                {revisitCompare.changed > 0
                  ? ` (순계 ${revisitCompare.netSteps > 0 ? "+" : ""}${revisitCompare.netSteps}계단)`
                  : revisitCompare.sameWeek
                    ? " — 같은 측정 주차"
                    : ""}
              </span>
              {revisitCompare.changes.length > 0 ? (
                <span data-testid="revisit-changes" className="break-keep text-[#0F6E6E]">
                  {revisitCompare.changes
                    .slice(0, 3)
                    .map((c) => `${c.name} ${c.from}→${c.to}위(${c.delta > 0 ? "+" : ""}${c.delta})`)
                    .join(" · ")}
                </span>
              ) : null}
            </>
          ) : (
            <span data-testid="revisit-first" className="hidden break-keep text-[#6B6A63] sm:inline">
              첫 방문 — 이 방 크기와 현재 주차를 1클릭으로 기억시키면 다음 주 새 GenRank 측정 때 순위 변동을 자동 비교합니다
            </span>
          )}
          <button
            type="button"
            data-testid="remember-room"
            onClick={saveLayout}
            className="ml-auto inline-flex min-h-[28px] shrink-0 items-center border border-[#0F6E6E] bg-[#0F6E6E] px-1.5 text-[10px] font-bold text-white hover:bg-[#0B5555]"
          >
            <span className="sm:hidden">{revisitCompare ? "다시 기억" : "기억하기"}</span>
            <span className="hidden sm:inline">{revisitCompare ? "현재 주차로 다시 기억" : `이 방 기억하기 (${catalog.weekIso})`}</span>
          </button>
        </section>

        {/* ── 핵심 발견 1줄 (SSR + 배치 실시간 갱신) ── */}
        <section data-testid="discovery-strip" className="mt-1 flex items-center gap-1.5 border-2 border-[#181A1B] bg-[#181A1B] px-2 py-1 text-[#F7F5EF] sm:mt-1.5">
          <span className="shrink-0 bg-[#0F6E6E] px-1 py-0.5 font-mono text-[9px] font-black">GenRank 발견</span>
          <p data-testid="discovery-strip-text" className="min-w-0 break-keep text-[11px] font-bold leading-snug sm:text-[12.5px]">
            {discovery.stripHeadline}
          </p>
        </section>

        {/* ── 판정 바 ── */}
        <section
          data-testid="verdict-bar"
          aria-live="polite"
          className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 border border-[#181A1B]/25 bg-[#FBF9F3] px-2 py-1.5 sm:mt-1.5 sm:gap-x-3 sm:px-3 sm:py-2"
        >
          <span
            data-testid="verdict"
            data-verdict={fit.verdict}
            className="inline-flex min-h-[36px] items-center border-2 px-2 font-mono text-[13px] font-black tracking-tight sm:min-h-[38px] sm:px-2.5 sm:text-[15px]"
            style={{ borderColor: verdictColor, color: verdictColor, backgroundColor: verdictBg }}
          >
            {fit.verdictLabel}
          </span>
          <dl className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[10px] text-[#3A3A36] sm:gap-x-4 sm:text-[11px]">
            <div className="flex items-baseline gap-1">
              <dt className="text-[#6B6A63]">
                <span className="hidden sm:inline">최소 통로</span>
                <span className="sm:hidden">통로</span>
              </dt>
              <dd data-testid="corridor-width" className="tnum font-black text-[12px] sm:text-[13px]" style={{ color: fit.corridor.ok ? "#0F6E6E" : "#C4342D" }}>
                {fit.corridor.width}cm
              </dd>
              <span className="hidden text-[#6B6A63] sm:inline">/ 기준 60cm</span>
            </div>
            <div className="flex items-baseline gap-1">
              <dt className="text-[#6B6A63]">
                <span className="hidden sm:inline">점유율</span>
                <span className="sm:hidden">점유</span>
              </dt>
              <dd data-testid="area-pct" className="tnum font-black text-[12px] sm:text-[13px]">
                {fmt(fit.areaPct)}%
              </dd>
            </div>
            <div className="flex items-baseline gap-1">
              <dt className="text-[#6B6A63]">
                <span className="hidden sm:inline">놓은 물건</span>
                <span className="sm:hidden">물건</span>
              </dt>
              <dd data-testid="placed-count" className="tnum font-black text-[12px] sm:text-[13px]">
                {placed.length}개
              </dd>
            </div>
          </dl>
          <p data-testid="verdict-summary" className="hidden min-w-0 basis-full break-keep text-[11.5px] leading-snug text-[#3A3A36] sm:block sm:basis-auto sm:flex-1">
            {summaryLine}
          </p>
          <p data-testid="genrank-verdict-line" className="hidden basis-full break-keep font-mono text-[10px] leading-snug text-[#6B6A63] sm:block">
            출처: GenRank.com · {catalog.weekIso} AI 추천 순위 기준
            {topPlaced
              ? ` · 놓은 물건 중 최고 순위: ${topPlaced.name} (${topPlaced.categoryName} ${topPlaced.rank}위)`
              : " · 팔레트에서 물건을 놓으면 GenRank 순위로 요약합니다"}
          </p>
        </section>

        {/* ── 판정 결과 바로 아래: 1클릭 흐름 4종 ── */}
        <div data-testid="quick-actions" className="mt-1 grid grid-cols-4 gap-1 sm:mt-1.5">
          <button
            type="button"
            data-testid="quick-swap"
            onClick={handleQuickSwap}
            className={
              discovery.alternatives.length > 0
                ? "inline-flex min-h-[36px] items-center justify-center border border-[#C4342D] bg-[#F7E3E0] px-1 font-mono text-[10px] font-bold text-[#C4342D] hover:bg-[#F1D3CF] sm:text-[11px]"
                : "inline-flex min-h-[36px] items-center justify-center border border-[#181A1B]/30 bg-[#FFFDF8] px-1 font-mono text-[10px] font-bold text-[#6B6A63] hover:border-[#181A1B] sm:text-[11px]"
            }
          >
            대체 모델{discovery.alternatives.length > 0 ? ` ${discovery.alternatives.length}` : ""}
          </button>
          <button
            type="button"
            data-testid="quick-checklist"
            onClick={handleChecklist}
            className="inline-flex min-h-[36px] items-center justify-center border border-[#181A1B] bg-[#181A1B] px-1 font-mono text-[10px] font-bold text-[#F7F5EF] hover:bg-[#333] sm:text-[11px]"
          >
            실측 체크리스트
          </button>
          <button
            type="button"
            data-testid="quick-png"
            onClick={handlePng}
            className="inline-flex min-h-[36px] items-center justify-center border border-[#181A1B] bg-[#181A1B] px-1 font-mono text-[10px] font-bold text-[#F7F5EF] hover:bg-[#333] sm:text-[11px]"
          >
            도면 PNG
          </button>
          <button
            type="button"
            data-testid="quick-share"
            onClick={handleShare}
            className="inline-flex min-h-[36px] items-center justify-center border border-[#181A1B] bg-[#181A1B] px-1 font-mono text-[10px] font-bold text-[#F7F5EF] hover:bg-[#333] sm:text-[11px]"
          >
            공유 링크
          </button>
        </div>

        {restoredFromLink ? (
          <p data-testid="restored-note" className="mt-1.5 font-mono text-[10.5px] font-bold text-[#0F6E6E]">
            ✓ 공유 링크에서 방·문·물건 배치를 그대로 복원했습니다.
          </p>
        ) : null}

        {/* ── 본문 3단 (모바일: 캔버스 → [발견 카드+팔레트] → 설정) ── */}
        <div className="mt-2.5 grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)_340px] lg:items-start">
          {/* CENTER: 도면 + 선택 물건 + 위반 목록 */}
          <section className="order-1 min-w-0 lg:order-2" aria-label="원룸 도면">
            <div className="border border-[#181A1B]/25 bg-[#FBF9F3] p-1 md:h-[calc(100vh-380px)] md:max-h-[640px] md:min-h-[380px]">
              <RoomCanvas
                room={clampDoorPos(room)}
                placed={placed}
                fit={fit}
                selected={selected}
                names={names}
                weekIso={catalog.weekIso}
                svgRef={svgRef}
                onSelect={setSelected}
                onMove={moveItem}
              />
            </div>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-[#6B6A63]">
              <span>■ 먹색 = 물건</span>
              <span className="text-[#0F6E6E]">■ 청록 = 문 열림·정면(도어/화면)</span>
              <span className="text-[#8A5A00]">▨ 주황 = 개폐 여유 구역</span>
              <span className="text-[#C4342D]">▨ 적색 = 간섭·겹침</span>
              <span>도면의 물건을 끌어 옮기면 5cm 단위로 스냅됩니다.</span>
            </p>

            {/* 선택한 물건 편집 */}
            <div data-testid="item-editor" className="mt-2 border border-[#181A1B]/25 bg-[#FBF9F3] p-2.5">
              {selectedItem && selectedPlaced ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="bg-[#181A1B] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#F7F5EF]">선택한 물건</span>
                    <h2 className="text-[14px] font-black leading-tight">{selectedItem.name}</h2>
                    <span className="border border-[#181A1B]/30 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                      {selectedItem.categoryName} · GenRank {selectedItem.rank}위
                    </span>
                    <a href={selectedItem.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-mini font-mono text-[10px]">
                      GenRank 원문 ↗
                    </a>
                    <Link href={itemPath(selectedItem)} className="font-mono text-[10px] font-bold text-[#0F6E6E] underline underline-offset-2">
                      규격 카드 →
                    </Link>
                  </div>
                  <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">
                    <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#6B6A63]">
                      가로(현재 배치)
                      <input
                        data-testid="item-w-input"
                        type="number"
                        inputMode="decimal"
                        min={5}
                        max={400}
                        step={0.5}
                        value={selectedPlaced.w}
                        onChange={(e) => editSize(selectedPlaced.slug, "w", Number(e.target.value))}
                        className="tnum w-[62px] border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#181A1B]"
                      />
                      cm
                    </label>
                    <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#6B6A63]">
                      세로(현재 배치)
                      <input
                        data-testid="item-d-input"
                        type="number"
                        inputMode="decimal"
                        min={5}
                        max={400}
                        step={0.5}
                        value={selectedPlaced.d}
                        onChange={(e) => editSize(selectedPlaced.slug, "d", Number(e.target.value))}
                        className="tnum w-[62px] border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#181A1B]"
                      />
                      cm
                    </label>
                    <span className="font-mono text-[10px] text-[#6B6A63]">회전 {selectedPlaced.rot}°</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        data-testid="rotate-selected"
                        onClick={() => rotateItem(selectedPlaced.slug)}
                        className="min-h-[36px] border border-[#181A1B] bg-[#181A1B] px-2.5 font-mono text-[11px] font-bold text-[#F7F5EF] hover:bg-[#333]"
                      >
                        ↻ 90° 회전
                      </button>
                      <button
                        type="button"
                        data-testid="reset-size"
                        onClick={() => resetSize(selectedPlaced.slug)}
                        className="min-h-[36px] border border-[#181A1B]/50 bg-transparent px-2.5 font-mono text-[11px] font-bold hover:border-[#181A1B]"
                      >
                        치수 초기화
                      </button>
                      <button
                        type="button"
                        data-testid="remove-selected"
                        onClick={() => removeItem(selectedPlaced.slug)}
                        className="min-h-[36px] border border-[#C4342D] px-2.5 font-mono text-[11px] font-bold text-[#C4342D] hover:bg-[#F7E3E0]"
                      >
                        방에서 빼기
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 break-keep text-[11px] leading-snug text-[#3A3A36]">
                    <strong>대표 규격</strong> {fmt(selectedItem.w)}×{fmt(selectedItem.d)}×{fmt(selectedItem.h)}cm · {selectedItem.specSource}
                    <span className="text-[#6B6A63]">
                      {" "}
                      — {selectedItem.note}
                      {selectedItem.frontClear > 0 ? ` · ${selectedItem.frontLabel}` : ""}
                      {selectedItem.backClear > 0 ? ` · ${selectedItem.backLabel}` : ""}
                    </span>
                  </p>
                </>
              ) : (
                <p className="break-keep text-[12px] text-[#3A3A36]">
                  도면 위 물건을 누르면 <strong>치수 수정·90° 회전·방에서 빼기</strong>가 여기에 열립니다. 아래 <strong>GenRank AI 추천 팔레트</strong>에서 물건을 눌러 놓아 보세요.
                </p>
              )}
            </div>

            {/* 위반 목록 */}
            <div data-testid="violations" className="mt-2 border border-[#181A1B]/25 bg-[#FBF9F3] p-2.5">
              <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.08em] text-[#6B6A63]">
                간섭·여유 판정 {issueCount > 0 ? `(${issueCount})` : "(0) — 통과"}
              </h2>
              {issueCount === 0 ? (
                <p className="mt-1 break-keep text-[12px] text-[#0F6E6E]">
                  ✓ 물체 겹침 0 · 문 열림 간섭 0 · 통로 {fit.corridor.width}cm · 창문·콘센트 가림 0 · 배면·전면 여유 OK
                </p>
              ) : (
                <ul className="mt-1 flex flex-col gap-1">
                  {fit.violations.map((v, i) => (
                    <li
                      key={i}
                      data-testid={`violation-${v.kind}`}
                      className={`flex items-start gap-1.5 break-keep text-[11.5px] leading-snug ${v.severity === "error" ? "text-[#C4342D]" : "text-[#7A5200]"}`}
                    >
                      <span className="mt-[1px] shrink-0 font-mono text-[9.5px] font-black uppercase">
                        {v.severity === "error" ? "불가" : "주의"}
                      </span>
                      <span>{v.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* RIGHT: GenRank 데이터 발굴 카드 + AI 추천 팔레트 + 놓은 물건 */}
          <aside className="order-2 min-w-0 lg:order-3" aria-label="GenRank 데이터 발굴과 AI 추천 팔레트">
            <DiscoveryCard discovery={discovery} catalog={catalog} presetStats={presetStats} onSwap={swapToAlt} weekIso={catalog.weekIso} />
            <section className="mt-2 border border-[#181A1B]/25 bg-[#FBF9F3] p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                <h2 className="text-[15px] font-black tracking-tight">GenRank AI 추천 팔레트</h2>
                <span className="font-mono text-[10px] text-[#6B6A63]">
                  {catalog.weekIso} · AI 6곳 추천 {Object.keys(catalog.bySlug).length}개 항목
                </span>
              </div>
              <p className="mt-1 break-keep font-mono text-[10px] text-[#3A3A36]">
                <strong>출처: GenRank.com</strong> · 실제 GenRank API v2 주간 순위에서 가져온 항목입니다. 칩을 누르면 내 도면에 바로 놓입니다.
              </p>
              <div className="-mx-0.5 mt-2 flex gap-1 overflow-x-auto px-0.5 pb-1" role="tablist" aria-label="가전·가구 카테고리">
                {catalog.categories.map((c) => {
                  const on = c.key === activeCat;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      data-testid={`tab-${c.key}`}
                      onClick={() => setActiveCat(c.key)}
                      className={`inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap border px-2 font-mono text-[11px] font-bold transition ${
                        on
                          ? "border-[#181A1B] bg-[#181A1B] text-[#F7F5EF]"
                          : "border-[#181A1B]/30 bg-[#FFFDF8] text-[#3A3A36] hover:border-[#181A1B]"
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>

              {catalog.categories.map((c) => (
                <div key={c.key} className={c.key === activeCat ? "mt-1.5 block" : "hidden"} role="tabpanel" aria-label={`${c.name} AI 추천`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <p className="break-keep text-[11.5px] font-bold text-[#3A3A36]">{c.blurb}</p>
                    <a href={c.genrankUrl} target="_blank" rel="noopener noreferrer" data-testid={`cat-link-${c.key}`} className="inline-flex min-h-[30px] items-center border border-[#181A1B]/35 bg-[#FFFDF8] px-1.5 font-mono text-[10px] font-bold text-[#181A1B] hover:border-[#181A1B]">
                      GenRank {c.name} 전체 ↗
                    </a>
                  </div>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {c.items.map((it) => {
                      const isPlaced = placed.some((p) => p.slug === it.slug);
                      const delta = it.previousRank !== null && it.previousRank !== undefined ? it.previousRank - it.rank : null;
                      return (
                        <li key={it.slug} className="border border-[#181A1B]/20 bg-[#FFFDF8] p-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-black leading-tight">{it.name}</p>
                              <p className="mt-0.5 font-mono text-[10px] leading-tight text-[#6B6A63]">
                                <span className="font-bold text-[#0F6E6E]">GenRank {it.rank}위</span> · {it.kindLabel} · {fmt(it.w)}×{fmt(it.d)}×{fmt(it.h)}cm
                                {delta !== null ? ` · 전주 대비 ${delta > 0 ? "+" : ""}${delta}계단` : ""}
                              </p>
                              <p className="mt-0.5 break-keep text-[10.5px] leading-snug text-[#3A3A36]">
                                {it.frontClear > 0 ? `${it.frontLabel} · ` : ""}
                                {it.backClear > 0 ? `${it.backLabel} · ` : ""}
                                규격: {it.specSource}
                              </p>
                            </div>
                            <button
                              type="button"
                              data-testid={`add-${it.slug}`}
                              aria-pressed={isPlaced}
                              onClick={() => toggleItem(it.slug)}
                              className={`inline-flex min-h-[36px] shrink-0 items-center border px-2 font-mono text-[11px] font-bold ${
                                isPlaced
                                  ? "border-[#0F6E6E] bg-[#0F6E6E] text-[#F7F5EF]"
                                  : "border-[#181A1B] bg-[#181A1B] text-[#F7F5EF] hover:bg-[#333]"
                              }`}
                            >
                              {isPlaced ? "놓임 ✓" : "＋ 놓기"}
                            </button>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px]">
                            <a
                              href={it.genrankUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`genrank-link-${it.slug}`}
                              className="inline-flex min-h-[30px] items-center border border-[#181A1B]/45 bg-[#F7F5EF] px-1.5 font-bold text-[#181A1B] hover:border-[#181A1B]"
                            >
                              GenRank 원문 보기 ↗
                            </a>
                            <Link href={itemPath(it)} className="inline-flex min-h-[30px] items-center border border-[#0F6E6E]/50 px-1.5 font-bold text-[#0F6E6E] underline underline-offset-2">
                              규격 카드 →
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <p className="mt-2 break-keep font-mono text-[9.5px] leading-snug text-[#6B6A63]">
                ※ AI 추천 순위·점수는 GenRank API v2 실측입니다. 대표 규격은 제조사 공식 스펙(구매 전 실측 필요)이며, 치수는 직접 수정할 수 있습니다.
              </p>
            </section>

            {/* 놓은 물건 목록 */}
            <section data-testid="placed-list" className="mt-2 border border-[#181A1B]/25 bg-[#FBF9F3] p-2.5">
              <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.08em] text-[#6B6A63]">
                놓은 물건 ({placed.length}) — 누르면 선택
              </h2>
              {placed.length === 0 ? (
                <p className="mt-1 break-keep text-[11.5px] text-[#3A3A36]">
                  아직 놓은 물건이 없습니다. 위 팔레트에서 <strong>＋ 놓기</strong>를 누르세요.
                </p>
              ) : (
                <ul className="mt-1 flex flex-col gap-1">
                  {placed.map((p) => {
                    const st = fit.itemStatus[p.slug] ?? "ok";
                    const c = catalog.bySlug[p.slug];
                    const on = selected === p.slug;
                    return (
                      <li key={p.slug}>
                        <button
                          type="button"
                          data-testid={`placed-row-${p.slug}`}
                          onClick={() => setSelected(p.slug)}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 border px-2 py-1 text-left ${
                            on ? "border-[#0F6E6E] bg-[#E7F1EF]" : "border-[#181A1B]/20 bg-[#FFFDF8] hover:border-[#181A1B]/50"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-bold leading-tight">{c?.shortName ?? p.slug}</span>
                            <span className="block font-mono text-[10px] text-[#6B6A63]">
                              {fmt(p.w)}×{fmt(p.d)}cm · {p.rot}°{c ? ` · GenRank ${c.rank}위` : ""}
                            </span>
                          </span>
                          <span
                            className="shrink-0 font-mono text-[9.5px] font-black"
                            style={{ color: st === "error" ? "#C4342D" : st === "warn" ? "#8A5A00" : "#0F6E6E" }}
                          >
                            {st === "error" ? "불가" : st === "warn" ? "주의" : "OK"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="mt-2 border-t border-[#181A1B]/15 pt-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="save-layout"
                    onClick={saveLayout}
                    className="inline-flex min-h-[36px] items-center border border-[#181A1B] bg-[#181A1B] px-2 font-mono text-[11px] font-bold text-[#F7F5EF] hover:bg-[#333]"
                  >
                    ☆ 이 배치 저장
                  </button>
                  <span data-testid="saved-count" className="font-mono text-[10.5px] text-[#6B6A63]">
                    저장 {saved.length}개
                  </span>
                  <span className="font-mono text-[10px] text-[#6B6A63]">— 다시 열 때 그대로 불러옵니다</span>
                </div>
                {saved.length > 0 ? (
                  <ul data-testid="saved-list" className="mt-1 flex flex-col gap-1">
                    {saved.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-1.5 border border-[#181A1B]/20 bg-[#FFFDF8] px-1.5 py-1">
                        <span className="min-w-0 truncate font-mono text-[10px] text-[#3A3A36]">{s.name}</span>
                        <span className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            data-testid="load-layout"
                            onClick={() => loadLayout(s)}
                            className="min-h-[30px] border border-[#0F6E6E] px-1.5 font-mono text-[10px] font-bold text-[#0F6E6E]"
                          >
                            불러오기
                          </button>
                          <button
                            type="button"
                            data-testid="delete-layout"
                            onClick={() => deleteLayout(s.id)}
                            className="min-h-[30px] border border-[#181A1B]/30 px-1.5 font-mono text-[10px] font-bold text-[#6B6A63]"
                          >
                            삭제
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>
          </aside>

          {/* LEFT: 방 설정 + 바로 할 일 */}
          <aside className="order-3 min-w-0 lg:order-1" aria-label="방 설정과 바로 할 일">
            <section className="border border-[#181A1B]/25 bg-[#FBF9F3] p-2.5">
              <h2 className="text-[15px] font-black tracking-tight">내 방 설정</h2>
              <div className="mt-1.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6A63]">방 크기 프리셋</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {PRESET_ORDER.map((id) => {
                    const p = PRESETS[id];
                    const on = activePreset === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`preset-${id}`}
                        onClick={() => applyPreset(id)}
                        className={`inline-flex min-h-[38px] flex-col justify-center border px-2 text-left ${
                          on ? "border-[#181A1B] bg-[#181A1B] text-[#F7F5EF]" : "border-[#181A1B]/30 bg-[#FFFDF8] hover:border-[#181A1B]"
                        }`}
                      >
                        <span className="text-[11.5px] font-bold leading-tight">{p.name}</span>
                        <span className="font-mono text-[9.5px] leading-tight opacity-80">
                          {p.w}×{p.h}cm
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#6B6A63]">
                    가로
                    <input
                      data-testid="room-w"
                      type="number"
                      min={150}
                      max={1000}
                      step={5}
                      value={room.w}
                      onChange={(e) => updateDimension("w", Number(e.target.value))}
                      className="tnum w-[64px] border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#181A1B]"
                    />
                    cm
                  </label>
                  <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#6B6A63]">
                    세로
                    <input
                      data-testid="room-h"
                      type="number"
                      min={150}
                      max={1000}
                      step={5}
                      value={room.h}
                      onChange={(e) => updateDimension("h", Number(e.target.value))}
                      className="tnum w-[64px] border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#181A1B]"
                    />
                    cm
                  </label>
                </div>
              </div>

              <hr className="my-2 border-[#181A1B]/15" />

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6A63]">현관문 위치·여는 방향</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {WALLS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      data-testid={`door-wall-${w}`}
                      aria-pressed={room.door.wall === w}
                      onClick={() => setDoorWall(w)}
                      className={`min-h-[34px] border px-2 font-mono text-[10.5px] font-bold ${
                        room.door.wall === w ? "border-[#181A1B] bg-[#181A1B] text-[#F7F5EF]" : "border-[#181A1B]/30 bg-[#FFFDF8]"
                      }`}
                    >
                      {WALL_LABEL[w]}
                    </button>
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-2 gap-1">
                  {(["in", "out"] as Swing[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      data-testid={`door-swing-${s}`}
                      aria-pressed={room.door.swing === s}
                      onClick={() => setDoorField("swing", s)}
                      className={`min-h-[34px] border px-2 font-mono text-[10.5px] font-bold ${
                        room.door.swing === s ? "border-[#0F6E6E] bg-[#0F6E6E] text-white" : "border-[#181A1B]/30 bg-[#FFFDF8]"
                      }`}
                    >
                      {SWING_LABEL[s]}
                    </button>
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-2 gap-1">
                  {(["low", "high"] as Hinge[]).map((h) => (
                    <button
                      key={h}
                      type="button"
                      data-testid={`door-hinge-${h}`}
                      aria-pressed={room.door.hinge === h}
                      onClick={() => setDoorField("hinge", h)}
                      className={`min-h-[34px] border px-2 font-mono text-[10.5px] font-bold ${
                        room.door.hinge === h ? "border-[#181A1B] bg-[#181A1B] text-[#F7F5EF]" : "border-[#181A1B]/30 bg-[#FFFDF8]"
                      }`}
                    >
                      {h === "low" ? (room.door.wall === "left" || room.door.wall === "right" ? "위쪽 경첩" : "왼쪽 경첩") : room.door.wall === "left" || room.door.wall === "right" ? "아래쪽 경첩" : "오른쪽 경첩"}
                    </button>
                  ))}
                </div>
                <label className="mt-1.5 flex items-center gap-2 font-mono text-[10.5px] text-[#6B6A63]">
                  문 위치
                  <input
                    data-testid="door-pos"
                    type="range"
                    min={room.door.width / 2}
                    max={Math.max(room.door.width / 2, lineLen(room, room.door.wall) - room.door.width / 2)}
                    step={5}
                    value={room.door.pos}
                    onChange={(e) => setDoorField("pos", Number(e.target.value))}
                    className="h-8 flex-1 accent-[#0F6E6E]"
                  />
                  <span className="tnum w-[46px] text-right font-bold text-[#181A1B]">{room.door.pos}cm</span>
                </label>
                <p className="font-mono text-[9.5px] text-[#6B6A63]">
                  문 폭 90cm 기준 · {HINGE_LABEL[room.door.hinge]} · {SWING_LABEL[room.door.swing]} 90°
                </p>
              </div>

              <hr className="my-2 border-[#181A1B]/15" />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#6B6A63]" htmlFor="window-select">
                    창문
                  </label>
                  <select
                    id="window-select"
                    data-testid="window-wall"
                    value={room.window ? room.window.wall : "none"}
                    onChange={(e) => setWindowWall(e.target.value)}
                    className="mt-0.5 min-h-[36px] w-full border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 font-mono text-[11px] font-bold"
                  >
                    <option value="none">없음</option>
                    {WALLS.map((w) => (
                      <option key={w} value={w}>
                        {WALL_LABEL[w]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#6B6A63]" htmlFor="outlet-select">
                    콘센트
                  </label>
                  <select
                    id="outlet-select"
                    data-testid="outlet-wall"
                    value={room.outlet ? room.outlet.wall : "none"}
                    onChange={(e) => setOutletWall(e.target.value)}
                    className="mt-0.5 min-h-[36px] w-full border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 font-mono text-[11px] font-bold"
                  >
                    <option value="none">없음</option>
                    {WALLS.map((w) => (
                      <option key={w} value={w}>
                        {WALL_LABEL[w]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {room.window ? (
                <label className="mt-1.5 flex items-center gap-2 font-mono text-[10.5px] text-[#6B6A63]">
                  창문 위치
                  <input
                    data-testid="window-pos"
                    type="range"
                    min={room.window.width / 2}
                    max={Math.max(room.window.width / 2, lineLen(room, room.window.wall) - room.window.width / 2)}
                    step={5}
                    value={room.window.pos}
                    onChange={(e) =>
                      setRoom((r0) => (r0.window ? { ...r0, window: { ...r0.window, pos: Number(e.target.value) } } : r0))
                    }
                    className="h-8 flex-1 accent-[#0F6E6E]"
                  />
                  <span className="tnum w-[46px] text-right font-bold text-[#181A1B]">{room.window.pos}cm</span>
                </label>
              ) : null}
              {room.outlet ? (
                <label className="mt-1 flex items-center gap-2 font-mono text-[10.5px] text-[#6B6A63]">
                  콘센트 위치
                  <input
                    data-testid="outlet-pos"
                    type="range"
                    min={8}
                    max={Math.max(8, lineLen(room, room.outlet.wall) - 8)}
                    step={5}
                    value={room.outlet.pos}
                    onChange={(e) =>
                      setRoom((r0) => (r0.outlet ? { ...r0, outlet: { ...r0.outlet, pos: Number(e.target.value) } } : r0))
                    }
                    className="h-8 flex-1 accent-[#0F6E6E]"
                  />
                  <span className="tnum w-[46px] text-right font-bold text-[#181A1B]">{room.outlet.pos}cm</span>
                </label>
              ) : null}
              <p className="mt-1 break-keep font-mono text-[9.5px] leading-snug text-[#6B6A63]">
                측정 주차 {catalog.weekIso} ({catalog.weekStart} 시작) · 창문 앞 30cm·콘센트 주변 14cm를 물건이 덮으면 경고합니다.
              </p>
            </section>

            {/* 바로 할 일 */}
            <section data-testid="actions" className="mt-2 border border-[#181A1B]/25 bg-[#FBF9F3] p-2.5" aria-label="판정 후 바로 할 일">
              <h2 className="text-[15px] font-black tracking-tight">판정 후 바로 할 일</h2>
              <ol className="mt-1.5 flex flex-col gap-2">
                <li className="border border-[#181A1B]/20 bg-[#FFFDF8] p-2">
                  <p className="font-mono text-[10px] font-black text-[#0F6E6E]">01 · 도면 PNG 저장</p>
                  <button
                    type="button"
                    data-testid="download-png"
                    onClick={handlePng}
                    className="mt-1 inline-flex min-h-[38px] w-full items-center justify-center border border-[#181A1B] bg-[#181A1B] px-2 font-mono text-[11.5px] font-bold text-[#F7F5EF] hover:bg-[#333]"
                  >
                    ⭳ 현재 도면 PNG 다운로드
                  </button>
                  <p className="mt-1 break-keep text-[10.5px] leading-snug text-[#3A3A36]">판정 도장·치수선까지 담긴 도면 이미지를 카톡·에어비앤비·집주인에게 그대로 보냅니다.</p>
                </li>
                <li className="border border-[#181A1B]/20 bg-[#FFFDF8] p-2">
                  <p className="font-mono text-[10px] font-black text-[#0F6E6E]">02 · 도면 공유 링크</p>
                  <button
                    type="button"
                    data-testid="share-link"
                    onClick={handleShare}
                    className="mt-1 inline-flex min-h-[38px] w-full items-center justify-center border border-[#181A1B] bg-[#181A1B] px-2 font-mono text-[11.5px] font-bold text-[#F7F5EF] hover:bg-[#333]"
                  >
                    🔗 방·문·배치 링크 복사
                  </button>
                  <input
                    data-testid="share-url"
                    readOnly
                    value={shareUrl}
                    aria-label="공유 링크"
                    onFocus={(e) => e.currentTarget.select()}
                    className="mt-1 w-full border border-[#181A1B]/25 bg-[#F7F5EF] px-1.5 py-1 font-mono text-[9.5px] text-[#3A3A36]"
                  />
                </li>
                <li className="border border-[#181A1B]/20 bg-[#FFFDF8] p-2">
                  <p className="font-mono text-[10px] font-black text-[#0F6E6E]">03 · 구매 전 실측 체크리스트</p>
                  <button
                    type="button"
                    data-testid="copy-checklist"
                    onClick={handleChecklist}
                    className="mt-1 inline-flex min-h-[38px] w-full items-center justify-center border border-[#181A1B] bg-[#181A1B] px-2 font-mono text-[11.5px] font-bold text-[#F7F5EF] hover:bg-[#333]"
                  >
                    ⧉ 체크리스트 복사 (판매자·방문 문의용)
                  </button>
                  <p className="mt-1 break-keep text-[10.5px] leading-snug text-[#3A3A36]">현관문 통과 폭·엘리베이터 회전 반경·콘센트·배면 여유까지 현재 배치 값으로 바로 붙여 넣습니다.</p>
                </li>
                <li className="border border-[#181A1B]/20 bg-[#FFFDF8] p-2">
                  <p className="font-mono text-[10px] font-black text-[#0F6E6E]">04 · 이사 전 D-7 · 매주 월요일 새 주차 확인 (.ics)</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <input
                      data-testid="ics-date"
                      type="date"
                      value={icsDate}
                      min={todayYmd}
                      onChange={(e) => setIcsDate(e.target.value)}
                      className="min-h-[38px] border border-[#181A1B]/40 bg-[#FFFDF8] px-1.5 font-mono text-[11.5px] font-bold"
                    />
                    <button
                      type="button"
                      data-testid="download-ics"
                      onClick={handleIcs}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center border border-[#0F6E6E] bg-[#0F6E6E] px-2 font-mono text-[11.5px] font-bold text-white hover:bg-[#0B5555]"
                    >
                      ⭳ .ics 저장 (30분 전 알림)
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="weekly-ics"
                    onClick={handleWeeklyIcs}
                    className="mt-1 inline-flex min-h-[36px] w-full items-center justify-center border border-[#181A1B]/50 bg-[#FFFDF8] px-2 font-mono text-[11px] font-bold text-[#181A1B] hover:border-[#181A1B]"
                  >
                    ⭳ 매주 월요일 새 GenRank 주차 확인 .ics (다음 {nextWeek ? `${nextWeek.basisDate} ${dDayLabel(nextWeek.basisDate, todayYmd)}` : "+7일"})
                  </button>
                  <p className="mt-1 break-keep text-[10.5px] leading-snug text-[#3A3A36]">
                    기본 +7일(이사 전 D-7) 오전 10시(KST) — 이사·가전 배송 예약일에 맞춰 바꾸세요. 매주 월요일 GenRank 새 주차 측정이 발표되면 이 화면에서 저장한 방의 배치 가전 순위 변동을 다시 확인하세요. TRIGGER:-PT30M.
                  </p>
                </li>
              </ol>
              <p data-testid="action-message" aria-live="polite" className="mt-1.5 min-h-[18px] break-keep font-mono text-[10.5px] font-bold text-[#0F6E6E]">
                {message ?? ""}
              </p>
            </section>
          </aside>
        </div>

        {/* ── 치수 출처 표 (제조사 공식 스펙 — GenRank API 계산값과 분리) ── */}
        <section id="spec-source-table" data-testid="spec-source-table-app" className="mt-4 border-t border-[#181A1B]/20 pt-2">
          <SpecSourceTable />
        </section>

        {/* ── 데이터 출처 안내 ── */}
        <section className="mt-3 border-t border-[#181A1B]/20 pt-2 font-mono text-[10px] leading-relaxed text-[#6B6A63]">
          <p data-testid="week-line">
            {catalog.weekFull} · 출처: GenRank.com · 상태: {catalog.sourceLabel} ({catalog.liveCategories}/{catalog.totalCategories} 카테고리 실시간) · 갱신{" "}
            {new Date(catalog.fetchedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}
          </p>
          <p className="break-keep">
            AI 추천 순위·점수·전주 순위·카테고리 1위·주간 변동은 GenRank API v2 <code>GET /categories/{"{key}"}/rankings?language=ko&limit=50</code>, AI 모델별 언급/시도는{" "}
            <code>GET /categories/{"{key}"}/matrix?language=ko&limit=50</code> 를 서버에서만 호출해 가져옵니다 (GENRANK_API_KEY는 서버 환경변수 전용 · TTL 캐시 · 실패 시 2026-52주 실측 스냅샷 폴백).
            규격은 제조사 공식 스펙 기반 대표값(치수 출처 표)이며 실제 모델·사이즈 구매 전 실측이 필요합니다.
          </p>
          <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
            <span className="text-[#181A1B]">GenRank 카테고리:</span>
            {catalog.categories.map((c) => (
              <a key={c.key} href={c.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-cat font-bold">
                {c.name} ↗
              </a>
            ))}
          </p>
        </section>
      </main>
    </div>
  );
}

function DiscoveryCard({
  discovery,
  catalog,
  presetStats,
  onSwap,
  weekIso,
}: {
  discovery: DiscoveryResult;
  catalog: RoomCatalog;
  presetStats: PresetFitStat[];
  onSwap: (alt: DiscoveryAlt) => void;
  weekIso: string;
}) {
  const { blocked, gap, weekly, spread, alternatives, presetStat } = discovery;
  return (
    <section id="discovery-card" data-testid="discovery-card" className="border-2 border-[#181A1B] bg-[#FBF9F3]">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[#181A1B]/25 bg-[#FFFDF8] px-2.5 py-1.5">
        <span className="bg-[#181A1B] px-1.5 py-0.5 font-mono text-[9.5px] font-black text-[#F7F5EF]">GENRANK 데이터 발굴</span>
        <h2 className="text-[13px] font-black tracking-tight sm:text-[15px]">AI 추천 순위 × 원룸 공간 적합성 — 이 서비스가 아니면 알 수 없는 역설</h2>
        <span className="ml-auto font-mono text-[9.5px] text-[#6B6A63]">
          <strong className="text-[#181A1B]">출처: GenRank.com</strong> · {weekIso} 실측 응답 ({catalog.previousWeek} → {catalog.weekStart}) 계산
        </span>
      </div>
      <div className="px-2.5 py-1.5">
        <p data-testid="discovery-headline" className="break-keep text-[12.5px] font-black leading-snug sm:text-[14px]">
          {discovery.headline}
        </p>
        {blocked ? (
          <p data-testid="discovery-blocked-detail" className="mt-0.5 break-keep font-mono text-[10px] leading-snug text-[#C4342D]">
            {blocked.status === "error" ? "불가" : "주의"} · {blocked.message} · 부족 −{fmt1(blocked.deficitCm)}cm ({blocked.label}) · GenRank #{blocked.rank} {deltaText(blocked.delta)}
          </p>
        ) : null}
        <p className="mt-0.5 break-keep font-mono text-[9.5px] leading-snug text-[#0F6E6E]">
          바로 세우기: “이 방 기억하기”를 1클릭하면 내 방 크기 + 현재 주차({weekIso})를 저장하고, 다음 주 새 GenRank 측정(매주 업데이트) 때 가격·모델 순위 변동을 이 화면에서 자동 비교합니다.
        </p>

        {/* 같은 카테고리 1클릭 대체 모델 — 이 방에 "통과: 입주 가능"이 되는 대안 (제목·발견 바로 아래 배치) */}
        <div data-testid="alt-area" className="mt-1.5">
          {alternatives.length > 0 ? (
            <ul data-testid="alt-list" className="flex flex-col gap-1">
              {alternatives.map((alt) => (
                <li
                  key={`${alt.fromSlug}-${alt.toSlug}`}
                  data-testid={`alt-${alt.fromSlug}-${alt.toSlug}`}
                  className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border border-[#C4342D] bg-[#F7E3E0] px-2 py-1.5"
                >
                  <p className="min-w-0 break-keep text-[11.5px] leading-snug text-[#181A1B]">
                    <strong className="text-[#C4342D]">원룸 안전 통과 대안</strong> — {alt.fromName} <span className="font-mono">#{alt.fromRank}</span> ({deltaText(alt.fromDelta)}) → <strong>{alt.toName}</strong> <span className="font-mono">#{alt.toRank}</span>{" "}
                    ({deltaText(alt.toDelta)}) · {alt.line}
                  </p>
                  <button
                    type="button"
                    data-testid={`swap-${alt.fromSlug}`}
                    onClick={() => onSwap(alt)}
                    className="inline-flex min-h-[36px] shrink-0 items-center border border-[#181A1B] bg-[#181A1B] px-2.5 font-mono text-[11px] font-bold text-[#F7F5EF] hover:bg-[#333]"
                  >
                    대체 모델로 바꾸기
                  </button>
                </li>
              ))}
            </ul>
          ) : blocked ? (
            <p data-testid="alt-none" className="break-keep font-mono text-[10px] leading-snug text-[#6B6A63]">
              같은 카테고리(2개 중 나머지 1개)에 이 방을 통과하는 대체 모델이 없습니다 — 배치를 옮기거나 치수·방 크기를 조정해 보세요.
            </p>
          ) : null}
        </div>

        <div className="mt-1.5 grid grid-cols-1 gap-1.5">
          {/* ① 카테고리 1위 대비 내 배치 항목 */}
          <div data-testid="insight-gap" className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.05em] text-[#0F6E6E]">① 카테고리 1위 vs 내 배치</p>
            {gap ? (
              gap.gap > 0 ? (
                <p className="mt-0.5 break-keep text-[11px] leading-snug text-[#181A1B]">
                  {gap.categoryName} 1위 <strong>{gap.topName}</strong> {fmt1(gap.topScore)}점 vs 이 방의 <strong>{gap.itemName}</strong> {gap.itemRank}위 {fmt1(gap.itemScore)}점 —{" "}
                  <strong className="text-[#C4342D]">{fmt1(gap.gap)}점 차</strong>(1위의 {gap.pctOfTop}%)
                </p>
              ) : (
                <p className="mt-0.5 break-keep text-[11px] leading-snug text-[#181A1B]">
                  이 방의 <strong>{gap.itemName}</strong>이 {gap.categoryName} <strong>1위 {fmt1(gap.itemScore)}점</strong> 그 자체입니다.
                </p>
              )
            ) : (
              <p className="mt-0.5 text-[11px] text-[#6B6A63]">물건을 놓으면 그 카테고리 1위와 점수·순위를 비교합니다.</p>
            )}
          </div>

          {/* ② 최근 1주 변동 */}
          <div data-testid="insight-weekly" className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.05em] text-[#0F6E6E]">② 최근 1주 AI 추천 변동 ({catalog.previousWeek} → {catalog.weekStart})</p>
            {weekly ? (
              <p className="mt-0.5 break-keep text-[11px] leading-snug text-[#181A1B]">
                {weekly.up ? (
                  <>
                    ↑ <strong>{weekly.up.name}</strong> {weekly.up.from}→{weekly.up.to}위 (+{weekly.up.delta})
                  </>
                ) : (
                  "상승 항목 없음"
                )}
                {" · "}
                {weekly.down ? (
                  <>
                    ↓ <strong>{weekly.down.name}</strong> {weekly.down.from}→{weekly.down.to}위 ({weekly.down.delta})
                  </>
                ) : (
                  "하락 항목 없음"
                )}
                {weekly.topMover ? (
                  <>
                    {" · "}1주 최대 변동: {weekly.topMover.categoryName} {weekly.topMover.name} {weekly.topMover.from}→{weekly.topMover.to}위 ({weekly.topMover.delta > 0 ? "+" : ""}
                    {weekly.topMover.delta})
                  </>
                ) : null}
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] text-[#6B6A63]">전주 순위 정보가 없습니다.</p>
            )}
          </div>

          {/* ③ AI 모델별 언급 편차 */}
          <div data-testid="insight-spread" className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.05em] text-[#0F6E6E]">
              ③ AI {spread?.modelCount ?? 6}곳 모델별 언급 편차 (최근 4주 {spread?.fromWeek ?? ""}~{spread?.toWeek ?? ""})
            </p>
            {spread ? (
              <p className="mt-0.5 break-keep text-[11px] leading-snug text-[#181A1B]">
                <strong>{spread.name}</strong> — <strong>{spread.maxModel}</strong> {spread.maxMentions}/{spread.trials}회 vs <strong>{spread.minModel}</strong> {spread.minMentions}/{spread.trials}회 언급 · AI {spread.modelCount}곳 편차{" "}
                <strong className="text-[#C4342D]">{spread.spread}회</strong> (총 {spread.mentions}/{spread.totalTrials}회)
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] text-[#6B6A63]">모델별 언급 데이터가 없습니다.</p>
            )}
          </div>

          {/* ④ 방 크기별 통과 비율 */}
          <div data-testid="insight-roomfit" className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
            <p className="font-mono text-[9px] font-black uppercase tracking-[0.05em] text-[#0F6E6E]">④ 이 방에 들어가는 AI 추천 비율 (프리셋 기본 배치 + 1)</p>
            <ul className="mt-0.5 flex flex-col gap-0.5 font-mono text-[10px] leading-snug">
              {presetStats.map((s) => (
                <li key={s.presetId} data-testid={`roomfit-${s.presetId}`} className={presetStat?.presetId === s.presetId ? "font-black text-[#0F6E6E]" : "text-[#3A3A36]"}>
                  {s.name} {s.w}×{s.h}cm: <strong>{s.total}개 중 {s.passCount}개 통과({s.pct}%)</strong>
                  {s.bestPassName ? ` · 최고 추천 ${s.bestPassName} #${s.bestPassRank}` : ""}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-1.5 break-keep font-mono text-[9.5px] leading-snug text-[#6B6A63]">
          ※ 순위·점수·전주 순위·AI 모델별 언급 수·1위 격차는 <strong>GenRank API v2 실측 응답</strong>에서 계산했습니다. 배치 여유 −cm는 제조사 공식 치수({" "}
          <a href="#spec-source-table" className="underline">
            치수 출처 표
          </a>
          )로 순수 기하 계산한 값이며 두 출처는 분리되어 있습니다.
        </p>
      </div>
    </section>
  );
}

function SiteHeader() {
  return (
    <header className="border-b border-[#F7F5EF]/20 bg-[#181A1B] text-[#F7F5EF]">
      <div className="mx-auto flex h-11 max-w-[1500px] items-center justify-between gap-3 px-3 sm:h-12 sm:px-5">
        <Link href="/" className="flex min-h-[44px] items-center gap-2.5" aria-label="내 원룸에 진짜 들어가? 홈">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#F7F5EF]/70 font-mono text-[10px] font-black tracking-tight">R13</span>
          <span className="text-[15px] font-black leading-none tracking-tight sm:text-[17px]">내 원룸에 진짜 들어가?</span>
          <span className="hidden font-mono text-[10px] text-[#B8B5AC] md:inline">AI 추천 가전·가구 2D 도면 간섭 판정기</span>
        </Link>
        <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-[#B8B5AC] sm:text-[10px]">
          GenRank 2027 · 0197
        </span>
      </div>
    </header>
  );
}
