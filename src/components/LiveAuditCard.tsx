"use client";

import { useState } from "react";
import type { LiveAudit } from "@/lib/live-audit";

export function fmtKst(iso: string): string {
  try {
    const parts = new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(iso));
    const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    return `${g("month")}-${g("day")} ${g("hour")}:${g("minute")} KST`;
  } catch {
    return iso;
  }
}

/** 느린 응답(로딩) 중에 보여 주는 스켈레톤 — 서버 Suspense fallback 과 재시도 로딩에 함께 쓴다. */
export function LiveAuditSkeleton() {
  return (
    <section className="live wrap" data-testid="live-skeleton" aria-busy="true" role="status">
      <div className="live-in">
        <p className="live-kicker">실측 발견 · GenRank API v2 실시간 응답</p>
        <h2>AI는 추천하면서 왜 반입 치수를 빼먹을까?</h2>
        <div className="sk-line sk-lg" />
        <div className="sk-line sk-md" />
        <div className="sk-bar" />
        <p className="live-loading">GenRank API 응답을 불러오는 중…</p>
      </div>
    </section>
  );
}

export interface LiveAuditCardProps {
  live: LiveAudit;
  onUpdate: (next: LiveAudit) => void;
}

/**
 * 「AI 답변 누락률」 카드 — 숫자는 전부 GenRank API v2 실시간 응답에서 계산한다.
 * 상태: live(정상) · loading(스켈레톤) · error(실패 + 재시도 + 저장본 측정 주) · empty(빈 응답 안내)
 */
export default function LiveAuditCard({ live, onUpdate }: LiveAuditCardProps) {
  const [loading, setLoading] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const retry = async () => {
    setLoading(true);
    setRetryError(null);
    try {
      const res = await fetch(`/api/live?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as LiveAudit;
      onUpdate(json);
    } catch {
      setRetryError("실시간 API 응답을 불러오지 못했습니다. 연결을 확인하고 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  const retryBtn = (
    <button type="button" className="live-btn" id="live-retry" data-testid="live-retry" onClick={retry} disabled={loading}>
      {loading ? "불러오는 중…" : "다시 불러오기"}
    </button>
  );

  if (loading) {
    return (
      <>
        <LiveAuditSkeleton />
        <p className="live-retry-note wrap" role="status">
          GenRank API에 다시 요청 중…
        </p>
      </>
    );
  }

  if (!live.ok) {
    return (
      <section className="live wrap" data-testid="live-card" data-state="error" aria-live="polite">
        <div className="live-in live-err">
          <p className="live-kicker">GenRank API v2 실시간 응답 · 연결 안 됨</p>
          <h2>실시간 API 응답을 불러오지 못했습니다</h2>
          <p className="live-err-msg" data-testid="live-error">
            {live.error}
          </p>
          <p className="live-meta">
            숫자를 지어내지 않습니다. 아래 계산·순위는 마지막 저장본 측정 주 <b>{live.fallbackWeekShort}</b> 기준으로 계속 동작해요. ·{" "}
            <a href={live.sourceUrl} target="_blank" rel="noopener noreferrer">
              GenRank.com 원문 보기 ↗
            </a>
          </p>
          <div className="live-actions">
            {retryBtn}
            <a className="live-link" href="/audit">
              AI 답변 원문 실측표 →
            </a>
          </div>
          {retryError ? (
            <p className="live-retry-note" role="alert" data-testid="live-retry-error">
              {retryError}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  if (live.source === "empty") {
    return (
      <section className="live wrap" data-testid="live-card" data-state="empty" aria-live="polite">
        <div className="live-in live-err">
          <p className="live-kicker">GenRank API v2 실시간 응답 · 빈 결과</p>
          <h2>이번 주 GenRank 응답이 아직 비어 있어요</h2>
          <p className="live-err-msg" data-testid="live-empty">
            {live.message}
          </p>
          <p className="live-meta">
            저장본 측정 주 <b>{live.fallbackWeekShort}</b> 기준으로 화면은 그대로 동작해요. ·{" "}
            <a href={live.sourceUrl} target="_blank" rel="noopener noreferrer">
              GenRank.com 원문 보기 ↗
            </a>
          </p>
          <div className="live-actions">
            {retryBtn}
            <a className="live-link" href="/audit">
              AI 답변 원문 실측표 →
            </a>
          </div>
          {retryError ? (
            <p className="live-retry-note" role="alert" data-testid="live-retry-error">
              {retryError}
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  // source === "live"
  const topQuestion = [...live.questions].sort((a, b) => b.passageAnswers - a.passageAnswers || b.answers - a.answers)[0];
  return (
    <section className="live wrap" data-testid="live-card" data-state="live" aria-live="polite">
      <div className="live-in">
        <p className="live-kicker">
          실측 발견 · GenRank API v2 실시간 응답 · 측정 주 <b>{live.weekShort}</b>
        </p>
        <h2>AI는 추천하면서 왜 반입 치수를 빼먹을까?</h2>
        <p className="live-big" data-testid="live-summary">
          이번 주 AI 답변 <b>{live.answerCount}편</b> 중 반입 치수(통로·복도·현관·문 폭·문틀·반입)를 말한 답변{" "}
          <b>{live.headline}편</b>
        </p>
        <p className="live-omit" data-testid="live-omit">
          → <b>{live.missing}편({live.missingPct}%)</b>은 반입 치수를 말하지 않았어요
        </p>
        <div
          className="omit-bar"
          role="img"
          aria-label={`반입 치수 누락률 ${live.missingPct}% — ${live.answerCount}편 중 ${live.missing}편 누락`}
        >
          <i style={{ width: `${Math.min(100, Math.max(0, live.missingPct))}%` }} />
          <span>누락 {live.missingPct}%</span>
        </div>
        <p className="live-terms" data-testid="live-terms">
          통로 폭 {live.widthTerms["통로 폭"] ?? 0} · 복도 폭 {live.widthTerms["복도 폭"] ?? 0} · 현관 폭 {live.widthTerms["현관 폭"] ?? 0} · 문 폭{" "}
          {live.widthTerms["문 폭"] ?? 0} · 문 너비 {live.widthTerms["문 너비"] ?? 0} · 문틀 {live.widthTerms["문틀"] ?? 0} · 반입 {live.banip}
          {" · "}문 열림 {live.doorOpen}편
        </p>
        <p className="live-meta">
          대표 질문 {live.questionCount}개 · {live.weekFull} · {fmtKst(live.at)} 갱신 ·{" "}
          <a href={live.sourceUrl} target="_blank" rel="noopener noreferrer">
            GenRank.com 원문 보기 ↗
          </a>
          {topQuestion ? (
            <>
              {" · "}가장 많이 언급된 질문: “{topQuestion.question}” ({topQuestion.answers}편 중 {topQuestion.passageAnswers}편)
            </>
          ) : null}
        </p>
        <div className="live-actions">
          {retryBtn}
          <a className="live-link" href="/audit">
            4주 전체 AI 답변 원문 실측표 →
          </a>
        </div>
        {retryError ? (
          <p className="live-retry-note" role="alert" data-testid="live-retry-error">
            {retryError}
          </p>
        ) : null}
      </div>
    </section>
  );
}
