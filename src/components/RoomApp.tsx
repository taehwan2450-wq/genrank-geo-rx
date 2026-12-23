"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import RoomCanvas from "./RoomCanvas";
import type { RoomCatalog } from "@/lib/catalog";
import {
  deltaText,
  findAlternatives,
  roomLabel,
  type DiscoveryAlt,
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
  weekStart?: string;
  weekIso?: string;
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
  presetId?: string;
  initialCategory?: string;
  initialSlug?: string | null;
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

export default function RoomApp({ catalog, presetId, initialCategory, initialSlug }: RoomAppProps) {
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
  const toolboxRef = useRef<HTMLDetailsElement | null>(null);
  const msgTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 공유 URL 복원 (?w=&h=&...&i=slug,x,y,rot,w,d;...) + 저장한 배치 불러오기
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
    msgTimer.current = setTimeout(() => setMessage(null), 3600);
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

  /* 1클릭 대체 모델 — 같은 카테고리에서 이 방에 통과하는 GenRank 대안 */
  const alternatives: DiscoveryAlt[] = useMemo(
    () => findAlternatives(room, placed, fit, catalog),
    [room, placed, fit, catalog],
  );

  /* 재방문 주차 비교: 저장한 방 vs 현재 주차 */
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

  /* ───────── 1클릭 동작 ───────── */
  const openPalette = () => {
    const el = toolboxRef.current ?? (document.getElementById("toolbox") as HTMLDetailsElement | null);
    if (!el) return;
    el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?${shareQuery}`;
    const ok = await copyText(url);
    flash(ok ? "공유 링크를 복사했습니다 — 카톡·동거인·집주인에게 그대로 보내세요." : "링크를 복사하지 못했습니다. 링크 상자를 길게 눌러 복사하세요.");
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

  const handleWeeklyIcs = () => {
    const target = nextWeek?.basisDate ?? icsDate;
    const weekInfo = nextWeek ? `${nextWeek.isoLabel} (${nextWeek.basisDate} 기준)` : "다음 주";
    const summary = `매주 월요일 — GenRank 새 주차 AI 추천 순위 재확인 (이사 전 D-7) · 내 원룸 ${room.w}×${room.h}cm`;
    const description = `저장한 방 ${roomLabel(room)} ${room.w}×${room.h}cm · 현재 ${catalog.weekIso} 기준 · 다음 주 ${weekInfo} 새 측정이 발표되면 이 화면(${SITE_URL})에서 배치 가전 순위 변동과 대체 모델을 다시 확인하세요. 판정: ${fit.verdictLabel} · 출처: GenRank.com`;
    const ics = buildIcs(target, summary, description);
    downloadBlob(new Blob([ics], { type: "text/calendar;charset=utf-8" }), `room-weekly-check-${target.replace(/-/g, "")}.ics`);
    flash(`매주 월요일 확인 .ics를 저장했습니다 (${target} 오전 10:00 · 30분 전 알림 · 다음 ${weekInfo}).`);
  };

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
    flash(`이 방(${roomLabel(room)} ${room.w}×${room.h}cm)과 현재 주차(${catalog.weekIso})를 기억했습니다 — 다음 주 새 측정 때 순위 변동을 자동 비교합니다.`);
  };

  const swapToAlt = (alt: DiscoveryAlt) => {
    const others = placed.filter((p) => p.slug !== alt.fromSlug);
    setPlaced([...others, alt.placement]);
    setSelected(alt.toSlug);
    flash(`대체 모델로 바꿨습니다: ${alt.fromName} #${alt.fromRank} → ${alt.toName} #${alt.toRank} (${deltaText(alt.toDelta)}) — 이 방에 통과하는 자리로 자동 배치했습니다.`);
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
    placed.length === 0
      ? "아직 놓은 물건이 없습니다 — 아래 ‘물건 놓기 / 교체’에서 가전·가구를 골라 도면에 놓아 보세요."
      : fit.verdict === "pass"
        ? "현관에서 방 중앙까지 60cm 통로가 확보되고, 문 열림·창문·콘센트 간섭이 없습니다."
        : topIssue
          ? `${topIssue.message}${issueCount > 1 ? ` 외 ${issueCount - 1}건` : ""}`
          : "";
  const topPlaced = placed
    .map((p) => catalog.bySlug[p.slug])
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .sort((a, b) => a.rank - b.rank)[0];
  const verdictColor = fit.verdict === "pass" ? "#0F766E" : fit.verdict === "warn" ? "#8A5A00" : "#B91C1C";
  const verdictBg = fit.verdict === "pass" ? "#E7F1EF" : fit.verdict === "warn" ? "#F6EEDC" : "#F7E3E0";
  const catalogEmpty = catalog.categories.every((c) => c.items.length === 0);

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#141413]">
      <SiteHeader catalog={catalog} />

      <main className="mx-auto w-full max-w-[1080px] px-3 pb-8 sm:px-5">
        {/* ══════════ 첫 화면 (Above the fold): 제목·부제 → 도면 → 3버튼 → 출처 한 줄 ══════════ */}
        <section data-testid="first-screen" className="pt-2">
          <div className="border-b-2 border-[#141413] pb-1.5">
            <h1 className="break-keep text-[24px] font-black leading-[1.02] tracking-[-0.035em] sm:text-[34px] lg:text-[40px]">
              내 원룸에 진짜 들어가?
            </h1>
            <p data-testid="headline-line" className="mt-0.5 break-keep text-[12.5px] font-semibold leading-snug text-[#2A2A27] sm:text-[15px]">
              AI가 &apos;원룸·소형&apos;이라 말한 <strong className="font-black">1,200편</strong> 중{" "}
              <a href="#audit" className="font-black text-[#0F766E] underline decoration-[#0F766E]/50 underline-offset-2 hover:decoration-[#0F766E]">
                896편(74.7%)
              </a>
              은 cm 수치를 안 적었습니다.
            </p>
          </div>

          <div className="mt-1.5 grid gap-1.5 sm:mt-2 sm:gap-2 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start lg:gap-4">
            {/* 2D SVG 도면 */}
            <div
              data-testid="drawing-frame"
              className="mx-auto w-full max-w-[352px] border border-[#141413]/30 bg-[#FBF9F3] p-1 sm:max-w-[430px] lg:max-w-none"
            >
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

            {/* 판정 한 줄 +핵심 1클릭 3버튼 */}
            <div className="flex min-w-0 flex-col gap-2">
              <div data-testid="verdict-bar" aria-live="polite" className="border border-[#141413]/25 bg-[#FBF9F3] px-2 py-1 sm:px-3 sm:py-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span
                    data-testid="verdict"
                    data-verdict={fit.verdict}
                    className="inline-flex min-h-[32px] items-center border-2 px-2 font-mono text-[13px] font-black tracking-tight sm:min-h-[38px] sm:px-2.5 sm:text-[16px]"
                    style={{ borderColor: verdictColor, color: verdictColor, backgroundColor: verdictBg }}
                  >
                    {fit.verdictLabel}
                  </span>
                  <dl className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[10.5px] text-[#2A2A27] sm:gap-x-4 sm:text-[12px]">
                    <div className="flex items-baseline gap-1">
                      <dt className="text-[#5F5E58]">최소 통로</dt>
                      <dd data-testid="corridor-width" className="tnum font-black" style={{ color: fit.corridor.ok ? "#0F766E" : "#B91C1C" }}>
                        {fit.corridor.width}cm
                      </dd>
                      <span className="hidden text-[#5F5E58] sm:inline">/ 기준 60cm</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <dt className="text-[#5F5E58]">점유</dt>
                      <dd data-testid="area-pct" className="tnum font-black">
                        {fmt(fit.areaPct)}%
                      </dd>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <dt className="text-[#5F5E58]">놓은 물건</dt>
                      <dd data-testid="placed-count" className="tnum font-black">
                        {placed.length}개
                      </dd>
                    </div>
                  </dl>
                </div>
                <p data-testid="verdict-summary" className="mt-1 hidden break-keep text-[12px] leading-snug text-[#2A2A27] sm:block">
                  {summaryLine}
                </p>
                {issueCount > 0 ? (
                  <ul data-testid="violations" className="mt-1 flex flex-col gap-0.5">
                    {fit.violations.map((v, i) => (
                      <li
                        key={i}
                        data-testid={`violation-${v.kind}`}
                        className={`flex items-start gap-1.5 break-keep text-[11.5px] leading-snug ${v.severity === "error" ? "text-[#B91C1C]" : "text-[#7A5200]"}`}
                      >
                        <span className="mt-[1px] shrink-0 font-mono text-[9.5px] font-black uppercase">
                          {v.severity === "error" ? "불가" : "주의"}
                        </span>
                        <span>{v.message}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p data-testid="genrank-verdict-line" className="mt-0.5 break-keep font-mono text-[10px] leading-snug text-[#5F5E58] sm:mt-1">
                  출처: GenRank.com · {catalog.weekIso} AI 추천 순위 기준
                  <span className="hidden sm:inline">
                    {topPlaced
                      ? ` · 놓은 물건 중 최고 순위: ${topPlaced.name} (${topPlaced.categoryName} ${topPlaced.rank}위)`
                      : " · 팔레트에서 물건을 놓으면 GenRank 순위로 요약합니다"}
                  </span>
                </p>
              </div>

              <div data-testid="primary-actions" className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid="open-palette"
                  onClick={openPalette}
                  className="inline-flex min-h-[46px] items-center justify-center border-2 border-[#141413] bg-[#141413] px-2 text-center font-mono text-[11.5px] font-black leading-tight text-[#F7F5EF] hover:bg-[#2E2E2A] sm:text-[13px]"
                >
                  <span>
                    물건 놓기/교체
                    {alternatives.length > 0 ? (
                      <span data-testid="alt-badge" className="ml-1 inline-flex bg-[#B91C1C] px-1 text-[10px] text-white">
                        대안 {alternatives.length}
                      </span>
                    ) : null}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="quick-checklist"
                  onClick={handleChecklist}
                  className="inline-flex min-h-[46px] items-center justify-center border-2 border-[#141413] bg-[#FBF9F3] px-2 text-center font-mono text-[11.5px] font-black leading-tight text-[#141413] hover:bg-[#EFEBE0] sm:text-[13px]"
                >
                  실측 복사
                </button>
                <button
                  type="button"
                  data-testid="quick-png"
                  onClick={handlePng}
                  className="inline-flex min-h-[46px] items-center justify-center border-2 border-[#141413] bg-[#FBF9F3] px-2 text-center font-mono text-[11.5px] font-black leading-tight text-[#141413] hover:bg-[#EFEBE0] sm:text-[13px]"
                >
                  PNG
                </button>
              </div>

              <p data-testid="action-message" aria-live="polite" className="empty:hidden min-h-0 break-keep font-mono text-[10.5px] font-bold leading-snug text-[#0F766E]">
                {message ?? ""}
              </p>

              {catalog.notice ? (
                <div
                  data-testid="api-notice"
                  role="status"
                  className="border border-[#8A5A00] bg-[#F6EEDC] px-2.5 py-1.5 text-[11px] font-medium leading-snug text-[#5E3E00]"
                >
                  <strong className="font-mono text-[10px] font-black uppercase tracking-[0.06em]">API 안내</strong> — {catalog.notice}
                </div>
              ) : null}
            </div>
          </div>

          <p data-testid="source-line" className="mt-1 flex flex-wrap items-center gap-x-1.5 font-mono text-[10px] leading-snug text-[#5F5E58] sm:mt-1.5 sm:text-[11px]">
            <span>
              출처:{" "}
              <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer" className="font-bold text-[#141413] underline underline-offset-2">
                GenRank.com
              </a>{" "}
              · 2026-11-29~12-20 실측(3,496편)
            </span>
            <span aria-hidden="true">·</span>
            <a href="#audit" className="underline underline-offset-2 hover:text-[#141413]">
              실측 방법·인용 원문
            </a>
            <span aria-hidden="true">·</span>
            <a href="#spec-source-table" className="underline underline-offset-2 hover:text-[#141413]">
              치수 출처 표
            </a>
          </p>
          {restoredFromLink ? (
            <p data-testid="restored-note" className="mt-1 font-mono text-[10.5px] font-bold text-[#0F766E]">
              공유 링크에서 방·문·물건 배치를 그대로 복원했습니다.
            </p>
          ) : null}
        </section>

        {/* ══════════ 물건 놓기 / 교체 · 방 설정 (접이식) ══════════ */}
        <details
          id="toolbox"
          ref={toolboxRef}
          open
          data-testid="toolbox-section"
          className="mt-3 scroll-mt-12 border-2 border-[#141413] bg-[#FBF9F3]"
        >
          <summary
            data-testid="toolbox-summary"
            className="flex cursor-pointer list-none items-center justify-between gap-2 bg-[#141413] px-2.5 py-1.5 text-[#F7F5EF]"
          >
            <span className="text-[13px] font-black tracking-tight sm:text-[15px]">물건 놓기 / 교체 — GenRank AI 추천 16개 · 방 설정</span>
            <span className="shrink-0 font-mono text-[10px]">{placed.length}개 놓음</span>
          </summary>

          <div className="px-2.5 pb-2.5 pt-2">
            {/* 1클릭 대체 모델 */}
            <div data-testid="alt-area">
              {alternatives.length > 0 ? (
                <ul data-testid="alt-list" className="flex flex-col gap-1.5">
                  {alternatives.map((alt, idx) => (
                    <li
                      key={`${alt.fromSlug}-${alt.toSlug}`}
                      data-testid={`alt-${alt.fromSlug}-${alt.toSlug}`}
                      className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border border-[#B91C1C] bg-[#F7E3E0] px-2 py-1.5"
                    >
                      <p className="min-w-0 flex-1 break-keep text-[12px] leading-snug text-[#141413]">
                        <strong className="text-[#B91C1C]">원룸 안전 통과 대안</strong> — {alt.fromName} <span className="font-mono">#{alt.fromRank}</span> ({deltaText(alt.fromDelta)}) →{" "}
                        <strong>{alt.toName}</strong> <span className="font-mono">#{alt.toRank}</span> ({deltaText(alt.toDelta)}) · {alt.line}
                      </p>
                      <button
                        type="button"
                        data-testid={`swap-${alt.fromSlug}`}
                        data-quick-swap={idx === 0 ? "1" : "0"}
                        onClick={() => swapToAlt(alt)}
                        className="inline-flex min-h-[40px] shrink-0 items-center border-2 border-[#141413] bg-[#141413] px-2.5 font-mono text-[11.5px] font-black text-[#F7F5EF] hover:bg-[#2E2E2A]"
                      >
                        대체 모델로 바꾸기
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p data-testid="alt-none" className="break-keep font-mono text-[10px] leading-snug text-[#5F5E58]">
                  불가·주의 물건이 생기면 같은 카테고리에서 이 방에 통과하는 대체 모델을 여기에 1클릭 버튼으로 제안합니다.
                </p>
              )}
            </div>

            {/* 선택한 물건 편집 */}
            <div data-testid="item-editor" className="mt-2 border border-[#141413]/25 bg-[#FFFDF8] p-2">
              {selectedItem && selectedPlaced ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="bg-[#141413] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#F7F5EF]">선택한 물건</span>
                    <h2 className="text-[14px] font-black leading-tight">{selectedItem.name}</h2>
                    <span className="border border-[#141413]/30 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                      {selectedItem.categoryName} · GenRank {selectedItem.rank}위
                    </span>
                    <a href={selectedItem.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-mini font-mono text-[10px]">
                      GenRank 원문 ↗
                    </a>
                    <Link href={itemPath(selectedItem)} className="font-mono text-[10px] font-bold text-[#0F766E] underline underline-offset-2">
                      규격 카드 →
                    </Link>
                  </div>
                  <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">
                    <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#5F5E58]">
                      가로
                      <input
                        data-testid="item-w-input"
                        type="number"
                        inputMode="decimal"
                        min={5}
                        max={400}
                        step={0.5}
                        value={selectedPlaced.w}
                        onChange={(e) => editSize(selectedPlaced.slug, "w", Number(e.target.value))}
                        className="tnum w-[62px] border border-[#141413]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#141413]"
                      />
                      cm
                    </label>
                    <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#5F5E58]">
                      세로
                      <input
                        data-testid="item-d-input"
                        type="number"
                        inputMode="decimal"
                        min={5}
                        max={400}
                        step={0.5}
                        value={selectedPlaced.d}
                        onChange={(e) => editSize(selectedPlaced.slug, "d", Number(e.target.value))}
                        className="tnum w-[62px] border border-[#141413]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#141413]"
                      />
                      cm
                    </label>
                    <span className="font-mono text-[10px] text-[#5F5E58]">회전 {selectedPlaced.rot}°</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        data-testid="rotate-selected"
                        onClick={() => rotateItem(selectedPlaced.slug)}
                        className="min-h-[40px] border-2 border-[#141413] bg-[#141413] px-2.5 font-mono text-[11px] font-bold text-[#F7F5EF] hover:bg-[#2E2E2A]"
                      >
                        90° 회전
                      </button>
                      <button
                        type="button"
                        data-testid="reset-size"
                        onClick={() => resetSize(selectedPlaced.slug)}
                        className="min-h-[40px] border border-[#141413]/50 bg-transparent px-2.5 font-mono text-[11px] font-bold hover:border-[#141413]"
                      >
                        치수 초기화
                      </button>
                      <button
                        type="button"
                        data-testid="remove-selected"
                        onClick={() => removeItem(selectedPlaced.slug)}
                        className="min-h-[40px] border border-[#B91C1C] px-2.5 font-mono text-[11px] font-bold text-[#B91C1C] hover:bg-[#F7E3E0]"
                      >
                        방에서 빼기
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 break-keep text-[11px] leading-snug text-[#2A2A27]">
                    <strong>대표 규격</strong> {fmt(selectedItem.w)}×{fmt(selectedItem.d)}×{fmt(selectedItem.h)}cm · {selectedItem.specSource}
                    <span className="text-[#5F5E58]">
                      {" "}
                      — {selectedItem.note}
                      {selectedItem.frontClear > 0 ? ` · ${selectedItem.frontLabel}` : ""}
                      {selectedItem.backClear > 0 ? ` · ${selectedItem.backLabel}` : ""}
                    </span>
                  </p>
                </>
              ) : (
                <p className="break-keep text-[12px] leading-snug text-[#2A2A27]">
                  도면 위 물건을 누르면 <strong>치수 수정·90° 회전·방에서 빼기</strong>가 여기에 열립니다. 아래 <strong>GenRank AI 추천 팔레트</strong>에서 물건을 눌러 놓아 보세요. 도면의 물건은 끌어서 5cm 단위로 옮길 수 있습니다.
                </p>
              )}
            </div>

            {/* GenRank AI 추천 팔레트 */}
            <section id="palette" className="mt-2 border-t border-[#141413]/20 pt-2" aria-label="GenRank AI 추천 팔레트">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                <h2 className="text-[15px] font-black tracking-tight">GenRank AI 추천 팔레트</h2>
                <span className="font-mono text-[10px] text-[#5F5E58]">
                  {catalog.weekIso} · AI 6곳 추천 {Object.keys(catalog.bySlug).length}개 항목
                </span>
              </div>
              <p className="mt-0.5 break-keep font-mono text-[10px] text-[#2A2A27]">
                <strong>출처: GenRank.com</strong> · GenRank API v2 주간 순위에서 가져온 항목입니다. 칩을 누르면 내 도면에 바로 놓입니다.
              </p>

              {catalogEmpty ? (
                <p data-testid="catalog-empty" className="mt-2 border border-[#8A5A00] bg-[#F6EEDC] px-2.5 py-2 text-[12px] leading-snug text-[#5E3E00]">
                  AI 추천 목록을 불러오지 못했습니다. 잠시 후 새로고침하면 GenRank API v2 응답을 다시 시도합니다.
                </p>
              ) : null}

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
                          ? "border-[#141413] bg-[#141413] text-[#F7F5EF]"
                          : "border-[#141413]/30 bg-[#FFFDF8] text-[#2A2A27] hover:border-[#141413]"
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
                    <p className="break-keep text-[11.5px] font-bold text-[#2A2A27]">{c.blurb}</p>
                    <a
                      href={c.genrankUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`cat-link-${c.key}`}
                      className="inline-flex min-h-[30px] items-center border border-[#141413]/35 bg-[#FFFDF8] px-1.5 font-mono text-[10px] font-bold text-[#141413] hover:border-[#141413]"
                    >
                      GenRank {c.name} 전체 ↗
                    </a>
                  </div>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {c.items.map((it) => {
                      const isPlaced = placed.some((p) => p.slug === it.slug);
                      const delta = it.previousRank !== null && it.previousRank !== undefined ? it.previousRank - it.rank : null;
                      return (
                        <li key={it.slug} className="border border-[#141413]/20 bg-[#FFFDF8] p-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-black leading-tight">{it.name}</p>
                              <p className="mt-0.5 font-mono text-[10px] leading-tight text-[#5F5E58]">
                                <span className="font-bold text-[#0F766E]">GenRank {it.rank}위</span> · {it.kindLabel} · {fmt(it.w)}×{fmt(it.d)}×{fmt(it.h)}cm
                                {delta !== null ? ` · 전주 대비 ${delta > 0 ? "+" : ""}${delta}계단` : ""}
                              </p>
                              <p className="mt-0.5 break-keep text-[10.5px] leading-snug text-[#2A2A27]">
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
                              className={`inline-flex min-h-[40px] shrink-0 items-center border px-2 font-mono text-[11px] font-bold ${
                                isPlaced
                                  ? "border-[#0F766E] bg-[#0F766E] text-[#F7F5EF]"
                                  : "border-[#141413] bg-[#141413] text-[#F7F5EF] hover:bg-[#2E2E2A]"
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
                              className="inline-flex min-h-[30px] items-center border border-[#141413]/45 bg-[#F7F5EF] px-1.5 font-bold text-[#141413] hover:border-[#141413]"
                            >
                              GenRank 원문 보기 ↗
                            </a>
                            <Link href={itemPath(it)} className="inline-flex min-h-[30px] items-center border border-[#0F766E]/50 px-1.5 font-bold text-[#0F766E] underline underline-offset-2">
                              규격 카드 →
                            </Link>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <p className="mt-2 break-keep font-mono text-[9.5px] leading-snug text-[#5F5E58]">
                ※ AI 추천 순위·점수는 GenRank API v2 실측입니다. 대표 규격은 제조사 공식 스펙(구매 전 실측 필요)이며, 치수는 직접 수정할 수 있습니다.
              </p>
            </section>

            {/* 놓은 물건 목록 */}
            <section data-testid="placed-list" className="mt-2 border-t border-[#141413]/20 pt-2">
              <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.06em] text-[#5F5E58]">
                놓은 물건 ({placed.length}) — 누르면 선택
              </h2>
              {placed.length === 0 ? (
                <p data-testid="empty-state" className="mt-1 border border-dashed border-[#141413]/40 bg-[#FFFDF8] px-2 py-2 break-keep text-[12px] leading-snug text-[#2A2A27]">
                  아직 놓은 물건이 0개입니다. 도면이 빈 방으로 바뀌었습니다 — 위 <strong>GenRank AI 추천 팔레트</strong>에서 <strong>＋ 놓기</strong>를 누르면 이 방에 바로 배치되고 판정이 다시 계산됩니다.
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
                            on ? "border-[#0F766E] bg-[#E7F1EF]" : "border-[#141413]/20 bg-[#FFFDF8] hover:border-[#141413]/50"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-bold leading-tight">{c?.shortName ?? p.slug}</span>
                            <span className="block font-mono text-[10px] text-[#5F5E58]">
                              {fmt(p.w)}×{fmt(p.d)}cm · {p.rot}°{c ? ` · GenRank ${c.rank}위` : ""}
                            </span>
                          </span>
                          <span
                            className="shrink-0 font-mono text-[9.5px] font-black"
                            style={{ color: st === "error" ? "#B91C1C" : st === "warn" ? "#8A5A00" : "#0F766E" }}
                          >
                            {st === "error" ? "불가" : st === "warn" ? "주의" : "OK"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* 방 설정 (접이식) */}
            <details data-testid="room-settings" className="mt-2 border border-[#141413]/25 bg-[#FFFDF8] p-2">
              <summary className="cursor-pointer font-mono text-[11px] font-black text-[#141413]">
                방 치수·현관문·창문·콘센트 설정 — 현재 {room.w}×{room.h}cm · 현관문 {WALL_LABEL[room.door.wall]}
              </summary>
              <div className="mt-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#5F5E58]">방 크기 프리셋</p>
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
                          on ? "border-[#141413] bg-[#141413] text-[#F7F5EF]" : "border-[#141413]/30 bg-[#FFFDF8] hover:border-[#141413]"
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
                  <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#5F5E58]">
                    가로
                    <input
                      data-testid="room-w"
                      type="number"
                      min={150}
                      max={1000}
                      step={5}
                      value={room.w}
                      onChange={(e) => updateDimension("w", Number(e.target.value))}
                      className="tnum w-[64px] border border-[#141413]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#141413]"
                    />
                    cm
                  </label>
                  <label className="flex items-center gap-1 font-mono text-[10.5px] text-[#5F5E58]">
                    세로
                    <input
                      data-testid="room-h"
                      type="number"
                      min={150}
                      max={1000}
                      step={5}
                      value={room.h}
                      onChange={(e) => updateDimension("h", Number(e.target.value))}
                      className="tnum w-[64px] border border-[#141413]/40 bg-[#FFFDF8] px-1.5 py-1 text-right font-mono text-[12px] font-bold text-[#141413]"
                    />
                    cm
                  </label>
                </div>
              </div>

              <hr className="my-2 border-[#141413]/15" />

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#5F5E58]">현관문 위치·여는 방향</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {WALLS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      data-testid={`door-wall-${w}`}
                      aria-pressed={room.door.wall === w}
                      onClick={() => setDoorWall(w)}
                      className={`min-h-[34px] border px-2 font-mono text-[10.5px] font-bold ${
                        room.door.wall === w ? "border-[#141413] bg-[#141413] text-[#F7F5EF]" : "border-[#141413]/30 bg-[#FFFDF8]"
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
                        room.door.swing === s ? "border-[#0F766E] bg-[#0F766E] text-white" : "border-[#141413]/30 bg-[#FFFDF8]"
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
                        room.door.hinge === h ? "border-[#141413] bg-[#141413] text-[#F7F5EF]" : "border-[#141413]/30 bg-[#FFFDF8]"
                      }`}
                    >
                      {h === "low" ? (room.door.wall === "left" || room.door.wall === "right" ? "위쪽 경첩" : "왼쪽 경첩") : room.door.wall === "left" || room.door.wall === "right" ? "아래쪽 경첩" : "오른쪽 경첩"}
                    </button>
                  ))}
                </div>
                <label className="mt-1.5 flex items-center gap-2 font-mono text-[10.5px] text-[#5F5E58]">
                  문 위치
                  <input
                    data-testid="door-pos"
                    type="range"
                    min={room.door.width / 2}
                    max={Math.max(room.door.width / 2, lineLen(room, room.door.wall) - room.door.width / 2)}
                    step={5}
                    value={room.door.pos}
                    onChange={(e) => setDoorField("pos", Number(e.target.value))}
                    className="h-8 flex-1 accent-[#0F766E]"
                  />
                  <span className="tnum w-[46px] text-right font-bold text-[#141413]">{room.door.pos}cm</span>
                </label>
                <p className="font-mono text-[9.5px] text-[#5F5E58]">
                  문 폭 90cm 기준 · {HINGE_LABEL[room.door.hinge]} · {SWING_LABEL[room.door.swing]} 90°
                </p>
              </div>

              <hr className="my-2 border-[#141413]/15" />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#5F5E58]" htmlFor="window-select">
                    창문
                  </label>
                  <select
                    id="window-select"
                    data-testid="window-wall"
                    value={room.window ? room.window.wall : "none"}
                    onChange={(e) => setWindowWall(e.target.value)}
                    className="mt-0.5 min-h-[36px] w-full border border-[#141413]/40 bg-[#FFFDF8] px-1.5 font-mono text-[11px] font-bold"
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
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#5F5E58]" htmlFor="outlet-select">
                    콘센트
                  </label>
                  <select
                    id="outlet-select"
                    data-testid="outlet-wall"
                    value={room.outlet ? room.outlet.wall : "none"}
                    onChange={(e) => setOutletWall(e.target.value)}
                    className="mt-0.5 min-h-[36px] w-full border border-[#141413]/40 bg-[#FFFDF8] px-1.5 font-mono text-[11px] font-bold"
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
                <label className="mt-1.5 flex items-center gap-2 font-mono text-[10.5px] text-[#5F5E58]">
                  창문 위치
                  <input
                    data-testid="window-pos"
                    type="range"
                    min={room.window.width / 2}
                    max={Math.max(room.window.width / 2, lineLen(room, room.window.wall) - room.window.width / 2)}
                    step={5}
                    value={room.window.pos}
                    onChange={(e) => setRoom((r0) => (r0.window ? { ...r0, window: { ...r0.window, pos: Number(e.target.value) } } : r0))}
                    className="h-8 flex-1 accent-[#0F766E]"
                  />
                  <span className="tnum w-[46px] text-right font-bold text-[#141413]">{room.window.pos}cm</span>
                </label>
              ) : null}
              {room.outlet ? (
                <label className="mt-1 flex items-center gap-2 font-mono text-[10.5px] text-[#5F5E58]">
                  콘센트 위치
                  <input
                    data-testid="outlet-pos"
                    type="range"
                    min={8}
                    max={Math.max(8, lineLen(room, room.outlet.wall) - 8)}
                    step={5}
                    value={room.outlet.pos}
                    onChange={(e) => setRoom((r0) => (r0.outlet ? { ...r0, outlet: { ...r0.outlet, pos: Number(e.target.value) } } : r0))}
                    className="h-8 flex-1 accent-[#0F766E]"
                  />
                  <span className="tnum w-[46px] text-right font-bold text-[#141413]">{room.outlet.pos}cm</span>
                </label>
              ) : null}
              <p className="mt-1 break-keep font-mono text-[9.5px] leading-snug text-[#5F5E58]">
                측정 주차 {catalog.weekIso} ({catalog.weekStart} 시작) · 창문 앞 30cm·콘센트 주변 14cm를 물건이 덮으면 경고합니다.
              </p>
            </details>
          </div>
        </details>

        {/* ══════════ 내 방 저장 · 다음 주 알림 (접이식) ══════════ */}
        <details id="saved" data-testid="saved-section" open className="mt-3 scroll-mt-12 border-2 border-[#141413] bg-[#FBF9F3]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 bg-[#141413] px-2.5 py-1.5 text-[#F7F5EF]">
            <span className="text-[13px] font-black tracking-tight sm:text-[15px]">내 방 저장 · 다음 주 알림</span>
            <span className="font-mono text-[10px]">저장 {saved.length}개</span>
          </summary>
          <div className="px-2.5 pb-2.5 pt-2">
            <p data-testid="revisit-week" className="font-mono text-[10.5px] leading-snug text-[#2A2A27]">
              현재 <strong>{catalog.weekIso}</strong> 측정 · 다음{" "}
              {nextWeek ? `${nextWeek.isoLabel} (${nextWeek.basisDate} 기준) ${dDayLabel(nextWeek.basisDate, todayYmd)}` : "주간 측정"}
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="remember-room"
                onClick={saveLayout}
                className="inline-flex min-h-[42px] items-center border-2 border-[#0F766E] bg-[#0F766E] px-2.5 font-mono text-[11.5px] font-black text-white hover:bg-[#0B5F59]"
              >
                {revisitCompare ? "현재 주차로 다시 기억" : `이 방 기억하기 (${catalog.weekIso})`}
              </button>
              <button
                type="button"
                data-testid="share-link"
                onClick={handleShare}
                className="inline-flex min-h-[42px] items-center border-2 border-[#141413] bg-[#FBF9F3] px-2.5 font-mono text-[11.5px] font-black text-[#141413] hover:bg-[#EFEBE0]"
              >
                공유 링크 복사
              </button>
              <span data-testid="saved-count" className="font-mono text-[10.5px] text-[#5F5E58]">
                저장 {saved.length}개
              </span>
            </div>
            <input
              data-testid="share-url"
              readOnly
              value={shareUrl}
              aria-label="공유 링크"
              onFocus={(e) => e.currentTarget.select()}
              className="mt-1 w-full border border-[#141413]/25 bg-[#F7F5EF] px-1.5 py-1 font-mono text-[9.5px] text-[#2A2A27]"
            />

            {revisitCompare ? (
              <p data-testid="revisit-badge" data-changed={revisitCompare.changed} className="mt-1.5 break-keep text-[12px] font-bold leading-snug text-[#141413]">
                저장한 {revisitCompare.roomLabel} · 지난 방문({revisitCompare.savedWeekIso}) 대비 배치 가전 AI 순위 변동 {revisitCompare.changed}건
                {revisitCompare.changed > 0
                  ? ` (순계 ${revisitCompare.netSteps > 0 ? "+" : ""}${revisitCompare.netSteps}계단)`
                  : revisitCompare.sameWeek
                    ? " — 같은 측정 주차"
                    : ""}
                {revisitCompare.changes.length > 0 ? (
                  <span data-testid="revisit-changes" className="block font-mono text-[10.5px] font-bold text-[#0F766E]">
                    {revisitCompare.changes
                      .slice(0, 3)
                      .map((c) => `${c.name} ${c.from}→${c.to}위(${c.delta > 0 ? "+" : ""}${c.delta})`)
                      .join(" · ")}
                  </span>
                ) : null}
              </p>
            ) : (
              <p data-testid="revisit-first" className="mt-1.5 break-keep font-mono text-[10px] leading-snug text-[#5F5E58]">
                아직 저장한 방이 없습니다 — ‘이 방 기억하기’를 누르면 방 크기와 현재 주차를 저장하고, 다음 주 새 GenRank 측정 때 배치 가전의 AI 순위 변동을 이 자리에서 자동 비교합니다.
              </p>
            )}

            {saved.length > 0 ? (
              <ul data-testid="saved-list" className="mt-1.5 flex flex-col gap-1">
                {saved.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-1.5 border border-[#141413]/20 bg-[#FFFDF8] px-1.5 py-1">
                    <span className="min-w-0 truncate font-mono text-[10px] text-[#2A2A27]">{s.name}</span>
                    <span className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        data-testid="load-layout"
                        onClick={() => loadLayout(s)}
                        className="min-h-[30px] border border-[#0F766E] px-1.5 font-mono text-[10px] font-bold text-[#0F766E]"
                      >
                        불러오기
                      </button>
                      <button
                        type="button"
                        data-testid="delete-layout"
                        onClick={() => deleteLayout(s.id)}
                        className="min-h-[30px] border border-[#141413]/30 px-1.5 font-mono text-[10px] font-bold text-[#5F5E58]"
                      >
                        삭제
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}

            <div data-testid="reminder" className="mt-2 border-t border-[#141413]/15 pt-2">
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.06em] text-[#0F766E]">
                이사 전 D-7 · 매주 월요일 새 주차 확인 (.ics 리마인더)
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <input
                  data-testid="ics-date"
                  type="date"
                  value={icsDate}
                  min={todayYmd}
                  onChange={(e) => setIcsDate(e.target.value)}
                  className="min-h-[40px] border border-[#141413]/40 bg-[#FFFDF8] px-1.5 font-mono text-[11.5px] font-bold"
                />
                <button
                  type="button"
                  data-testid="download-ics"
                  onClick={handleIcs}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center border-2 border-[#0F766E] bg-[#0F766E] px-2 font-mono text-[11.5px] font-black text-white hover:bg-[#0B5F59]"
                >
                  .ics 저장 (30분 전 알림)
                </button>
              </div>
              <button
                type="button"
                data-testid="weekly-ics"
                onClick={handleWeeklyIcs}
                className="mt-1 inline-flex min-h-[38px] w-full items-center justify-center border border-[#141413]/50 bg-[#FFFDF8] px-2 font-mono text-[11px] font-black text-[#141413] hover:border-[#141413]"
              >
                매주 월요일 새 GenRank 주차 확인 .ics (다음 {nextWeek ? `${nextWeek.basisDate} ${dDayLabel(nextWeek.basisDate, todayYmd)}` : "+7일"})
              </button>
              <p className="mt-1 break-keep font-mono text-[9.5px] leading-snug text-[#5F5E58]">
                기본 +7일(이사 전 D-7) 오전 10시(KST) — 이사·가전 배송 예약일에 맞춰 바꾸세요. 매주 월요일 GenRank 새 주차 측정이 발표되면 이 화면에서 저장한 방의 배치 가전 순위 변동을 다시 확인하세요. TRIGGER:-PT30M.
              </p>
            </div>
          </div>
        </details>
      </main>
    </div>
  );
}

function SiteHeader({ catalog }: { catalog: RoomCatalog }) {
  return (
    <header data-testid="site-header" className="sticky top-0 z-20 border-b-2 border-[#141413] bg-[#F7F5EF]">
      <div className="mx-auto flex h-10 w-full max-w-[1080px] items-center justify-between gap-2 px-3 sm:px-5">
        <Link href="/" className="flex min-h-[40px] items-center gap-2" aria-label="내 원룸에 진짜 들어가? 홈">
          <span className="flex h-6 w-8 shrink-0 items-center justify-center bg-[#141413] font-mono text-[10px] font-black tracking-tight text-[#F7F5EF]">R14</span>
          <span className="text-[13px] font-black leading-none tracking-tight sm:text-[15px]">내 원룸에 진짜 들어가?</span>
        </Link>
        <span className="flex items-center gap-1.5 font-mono text-[9.5px] leading-none text-[#5F5E58] sm:text-[10px]">
          <strong className="text-[#141413]">출처: GenRank.com</strong>
          <span className="hidden sm:inline" data-testid="data-source" data-source={catalog.source}>
            · {catalog.sourceLabel} ({catalog.liveCategories}/{catalog.totalCategories})
          </span>
        </span>
      </div>
    </header>
  );
}
