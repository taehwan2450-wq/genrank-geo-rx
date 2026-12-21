import { SITE_URL, type OgParams } from "./og";

/**
 * 결과 카드·도전장 링크·확률 계산 (v9) — 브라우저와 서버 어디서나 쓰는 순수 함수 모음.
 *
 * - 3지선다 무작위 추측(정답 확률 1/3)을 기준선으로 두고, 지금 성적 이상을 받을 확률(이항분포 꼬리확률)을
 *   "무작위 추측 대비 상위 N%"로 표시한다. 지어낸 순위가 아니라 계산 가능한 통계량이다.
 * - 도전장 고정 주소는 /play/{업종}/{질문 슬러그}(같은 질문의 카드가 여러 개면 ?c=N) — 같은 링크는 같은 문제·같은 결과다.
 */

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= kk; i += 1) r = (r * (n - kk + i)) / i;
  return r;
}

/** P(X >= correct), X ~ Binomial(answered, p). 기본 p = 1/3 (3지선다 무작위 추측). */
export function binomialTail(correct: number, answered: number, p = 1 / 3): number {
  if (answered <= 0) return 1;
  const k = Math.max(0, Math.min(answered, Math.round(correct)));
  let sum = 0;
  for (let i = k; i <= answered; i += 1) {
    sum += choose(answered, i) * Math.pow(p, i) * Math.pow(1 - p, answered - i);
  }
  return Math.max(0, Math.min(1, sum));
}

/** "무작위 추측 대비 상위 40.7%" (10% 미만은 소수 첫째 자리까지) */
export function randomGuessPercentileText(correct: number, answered: number): string | null {
  if (answered <= 0) return null;
  const pct = binomialTail(correct, answered) * 100;
  const rounded = pct >= 10 ? Math.round(pct) : Math.round(pct * 10) / 10;
  return `무작위 추측 대비 상위 ${rounded}%`;
}

/** 결과 카드 배지용 짧은 문구: "3/4 정답 · 상위 41%" */
export function shareBadgeText(correct: number, answered: number): string {
  if (answered <= 0) return "3지선다 도전장";
  const pct = binomialTail(correct, answered) * 100;
  const rounded = pct >= 10 ? Math.round(pct) : Math.round(pct * 10) / 10;
  return `${correct}/${answered} 정답 · 상위 ${rounded}%`;
}

/** 도전장 경로(고정 주소). 카드가 같은 질문에 여러 개면 ?c=N으로 어느 카드인지 고정한다. */
export function challengePath(categoryKey: string, questionSlug: string, cardIndex = 0): string {
  const base = `/play/${encodeURIComponent(categoryKey)}/${encodeURIComponent(questionSlug)}`;
  return cardIndex > 0 ? `${base}?c=${cardIndex}` : base;
}

export function challengeUrl(categoryKey: string, questionSlug: string, cardIndex = 0): string {
  return `${SITE_URL}${challengePath(categoryKey, questionSlug, cardIndex)}`;
}

/** 화면에 주소를 보여 줄 때 https:// 를 떼고 표시한다. */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** 결과 카드 글 공유 문구 */
export function shareResultText(opts: {
  correct: number;
  answered: number;
  questionText: string;
  url: string;
  weekLabel: string;
}): string {
  const pct = randomGuessPercentileText(opts.correct, opts.answered);
  return [
    `AI 인용 감별 점수 ${opts.correct}/${opts.answered}${pct ? ` · ${pct}` : ""}`,
    `“${opts.questionText}” — ${opts.weekLabel} GenRank 실측 AI 답변에서 실제로 인용한 문장은?`,
    opts.url,
  ].join("\n");
}

/** 결과 카드 PNG(/api/og)의 상대 경로 — 로컬·배포 어디서든 같은 페이지에서 열린다. */
export function shareCardImagePath(opts: {
  correct: number;
  answered: number;
  questionText: string;
  weekLabel: string;
}): string {
  const params: OgParams = {
    title: "AI 인용 감별 도전장",
    sub: `“${opts.questionText}” — 실제 AI 답변에 인용된 문장은?`,
    badge: shareBadgeText(opts.correct, opts.answered),
    kicker: "결과 카드 · 일일 AI 인용 문장 게임",
    foot: `데이터 출처: GenRank.com · 측정 주차 ${opts.weekLabel}`,
  };
  const sp = new URLSearchParams();
  sp.set("title", params.title);
  if (params.sub) sp.set("sub", params.sub);
  if (params.badge) sp.set("badge", params.badge);
  if (params.kicker) sp.set("kicker", params.kicker);
  if (params.foot) sp.set("foot", params.foot);
  return `/api/og?${sp.toString()}`;
}
