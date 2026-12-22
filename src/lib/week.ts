/**
 * GenRank 측정 주차 표기 도우미.
 * - GenRank 한국어 주간 인덱스의 week_start는 주가 시작하는 일요일(YYYY-MM-DD)이다.
 * - 화면에는 `2026-52주 (2026-12-21 기준)`처럼 ISO 주차와 기준일(그 주의 월요일)을 함께 보여준다.
 */

export interface MeasurementWeek {
  /** API week_start (일요일, YYYY-MM-DD) */
  weekStart: string;
  /** ISO 주차 라벨: 예) 2026-52주 */
  isoLabel: string;
  /** 기준일: week_start 다음 날(월요일), YYYY-MM-DD */
  basisDate: string;
  /** 측정 주간 범위: 예) 2026-12-20 ~ 2026-12-26 */
  rangeLabel: string;
  /** 짧은 표기: 예) 2026-52주 (2026-12-21 기준) */
  short: string;
  /** 긴 표기: 예) GenRank 측정 주차 2026-52주 (2026-12-21 기준 · 측정 주간 2026-12-20 ~ 2026-12-26) */
  full: string;
}

function parseYmd(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!m) return null;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(date.getTime()) ? null : date;
}

function toYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function isoWeekOf(date: Date): { year: number; week: number } {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7; // 월=1 … 일=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // 그 주의 목요일
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: d.getUTCFullYear(), week };
}

export function measurementWeek(weekStartRaw: string | null | undefined): MeasurementWeek | null {
  const start = parseYmd(weekStartRaw);
  if (!start) return null;
  const weekStart = toYmd(start);
  const basis = addDays(start, 1); // 일요일 시작 주의 월요일 = 기준일
  const end = addDays(start, 6);
  const { year, week } = isoWeekOf(basis);
  const isoLabel = `${year}-${week}주`;
  const basisDate = toYmd(basis);
  const rangeLabel = `${weekStart} ~ ${toYmd(end)}`;
  const short = `${isoLabel} (${basisDate} 기준)`;
  const full = `GenRank 측정 주차 ${isoLabel} (${basisDate} 기준 · 측정 주간 ${weekStart} ~ ${toYmd(end)})`;
  return { weekStart, isoLabel, basisDate, rangeLabel, short, full };
}

/** 다음 측정 주차(week_start + 7일) — 재검사 알림(.ics)·새 주차 배지에 쓴다. */
export function nextMeasurementWeek(weekStartRaw: string | null | undefined): MeasurementWeek | null {
  const w = measurementWeek(weekStartRaw);
  if (!w) return null;
  const start = parseYmd(w.weekStart);
  if (!start) return null;
  return measurementWeek(toYmd(addDays(start, 7)));
}

/** 서울(KST) 기준 오늘 날짜 YYYY-MM-DD — 상태 바의 '다음 측정 D-6' 계산용. */
export function kstTodayYmd(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** 다음 측정 기준일까지 남은 날 수 표기: D-6 · D-day · D+1 */
export function dDayLabel(targetYmd: string, todayYmd: string): string {
  const t = parseYmd(targetYmd);
  const n = parseYmd(todayYmd);
  if (!t || !n) return "";
  const diff = Math.round((t.getTime() - n.getTime()) / 86400000);
  if (diff === 0) return "D-day";
  return diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
}

/** 원본 week_start와 기준일을 함께 보여주는 상세 라벨 */
export function measurementWeekDetail(weekStartRaw: string | null | undefined): string {
  const w = measurementWeek(weekStartRaw);
  if (!w) return "측정 주차 정보 없음";
  return `측정 주차 ${w.isoLabel} (${w.basisDate} 기준) · API week_start ${w.weekStart}`;
}
