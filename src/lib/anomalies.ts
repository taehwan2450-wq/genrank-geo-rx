import { channelMeta, citationTypeLabel, fmtInt, fmtPct } from "./labels";
import { josa } from "./lab";
import {
  genrankCategoryUrl,
  genrankDisplayPath,
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankSourcesUrl,
  genrankWeekUrl,
} from "./links";
import type { DiagnosisResponse, QuestionDigest } from "./types";
import { measurementWeek } from "./week";

/**
 * 「2026-52주 실측 역설 탐지기 (Live Anomaly Finder)」 (v8).
 *
 * 선택한 업종의 GenRank API v2 응답(rankings · matrix · entities/{id}/overview ·
 * questions/{slug}/results · citations)을 교차 연산해, 이 서비스가 아니면 보기 어려운
 * 실측 역설 3종을 계산한다. 각 역설에는 분자/분모, 측정 주차, GenRank.com 원문 페이지
 * 직접 링크가 붙는다. 하드코딩 수치 없음 — 모든 값이 진단 번들의 실측 응답에서 나온다.
 */

export interface AnomalyFraction {
  label: string;
  /** 분자 */
  numerator: number;
  /** 분모 */
  denominator: number;
  /** "회" · "답변" · "채널" 등 단위 */
  unit: string;
  /** 화면 표시용 값 (예: "1/26회 (3.9%)") */
  value: string;
  href?: string;
  path?: string;
}

export interface Anomaly {
  id: "zero-mention-gap" | "external-citation-skew" | "channel-split";
  no: string;
  kicker: string;
  title: string;
  short: string;
  /** 역설의 주인공이 되는 실제 브랜드·장소 이름 — 지도 검색 등 실용 액션에 그대로 쓴다 */
  place?: string | null;
  body: string;
  weekStart: string;
  weekLabel: string;
  fractions: AnomalyFraction[];
  evidence: string;
  links: { label: string; href: string }[];
}

function pct1(ratio: number): string {
  if (ratio <= 0) return "0%";
  if (ratio >= 1) return "100%";
  return fmtPct(ratio, 1);
}

function hasBatchim(word: string): boolean {
  const clean = word.replace(/[^\uac00-\ud7a3a-zA-Z0-9]/g, "");
  if (!clean) return false;
  const code = clean.charCodeAt(clean.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** "으로/로" 조사 */
function josaRo(word: string): string {
  if (!word) return "로";
  const last = word.trim().slice(-1);
  // 숫자·영문으로 끝나는 이름은 읽는 소리 기준 대신 기본 "로"로 둔다.
  if (/[0-9A-Za-z]/.test(last)) return "로";
  return hasBatchim(word) ? "으로" : "로";
}

function linkFields(href: string | null | undefined): { href?: string; path?: string } {
  if (!href) return {};
  return { href, path: genrankDisplayPath(href) };
}

function normName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[\s·._\-/,&+]/g, "");
}

function brandInEntities(entityNames: string[], brandName: string): boolean {
  const target = normName(brandName);
  if (!target) return false;
  return entityNames.some((name) => {
    const n = normName(name);
    return n === target || n.includes(target) || target.includes(n);
  });
}

interface WeekMeta {
  weekStart: string;
  weekLabel: string;
  editionHref: string | null;
}

function weekMeta(d: DiagnosisResponse): WeekMeta {
  const weekStart = d.meta.weekStart || d.competitor?.weekStart || "";
  const week = measurementWeek(weekStart);
  return {
    weekStart,
    weekLabel: week?.isoLabel ?? weekStart,
    editionHref: weekStart ? genrankWeekUrl(weekStart, d.category.key) : null,
  };
}

interface DomainTally {
  domain: string;
  count: number;
  channels: string[];
  typeLabel: string;
}

/** 질문 요약(answers/results)에서 실제로 인용된 도메인과 그 채널을 집계한다. */
function tallyDigestDomains(digest: QuestionDigest): { domains: DomainTally[]; citedResponses: number; totalResponses: number } {
  const map = new Map<string, DomainTally>();
  let citedResponses = 0;
  for (const response of digest.responses) {
    if (!response.citations || response.citations.length === 0) continue;
    citedResponses += 1;
    const label = channelMeta(response.model_id, response.modelName).short;
    for (const citation of response.citations) {
      const prev = map.get(citation.domain) ?? {
        domain: citation.domain,
        count: 0,
        channels: [],
        typeLabel: citationTypeLabel(citation.type ?? "other"),
      };
      prev.count += 1;
      if (!prev.channels.includes(label)) prev.channels.push(label);
      map.set(citation.domain, prev);
    }
  }
  const domains = [...map.values()].sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
  return { domains, citedResponses, totalResponses: digest.responses.length };
}

/* ── 역설 1. 무주공산 역설 (Zero-Mention Gap) ── */
function zeroMentionGap(d: DiagnosisResponse, week: WeekMeta): Anomaly | null {
  const comp = d.competitor;
  if (!comp) return null;
  const digests = d.questionDigests ?? [];
  const hasDigest = (slug: string) => digests.some((dg) => dg.slug === slug);
  const weakActive = comp.weakQuestions.filter((q) => q.active);
  if (weakActive.length === 0) return null;

  const withDigest = weakActive.filter((q) => hasDigest(q.slug));
  const pool = withDigest.length > 0 ? withDigest : weakActive;
  const numeric = pool.filter((q) => q.inclusionRate !== null).sort((a, b) => (a.inclusionRate ?? 1) - (b.inclusionRate ?? 1));
  const target = numeric[0] ?? pool[0];
  if (!target) return null;

  const digest = digests.find((dg) => dg.slug === target.slug) ?? null;
  const tilt = digest ? tallyDigestDomains(digest) : null;
  const topDomain = tilt?.domains[0] ?? null;
  const secondDomain = tilt?.domains[1] ?? null;
  const digestMentions = digest ? digest.responses.filter((r) => brandInEntities(r.entityNames, comp.name)).length : 0;
  const digestTotal = digest?.responses.length ?? 0;

  const measured = target.channels.filter((c) => c.trials > 0);
  const zeros = measured.filter((c) => c.mentions === 0);
  const entityHref = comp.href;
  const questionHref = target.href;
  const categoryHref = genrankCategoryUrl(d.category.key);
  const strong = comp.strongQuestions[0] ?? null;
  const activeNumeric = comp.questions.filter((q) => q.active && q.inclusionRate !== null).map((q) => q.inclusionRate as number);
  const minTop = activeNumeric.length > 0 ? Math.min(...activeNumeric) : null;

  const fractions: AnomalyFraction[] = [];
  if (target.inclusionRate !== null) {
    fractions.push({
      label: `1위 ${comp.name} · 이 질문 4주 포함률`,
      numerator: target.mentions,
      denominator: target.trials,
      unit: "회",
      value: `${target.mentions}/${target.trials}회 (${pct1(target.inclusionRate)})`,
      ...linkFields(questionHref),
    });
  } else {
    fractions.push({
      label: `1위 ${comp.name} · 이 질문 4주 포함률`,
      numerator: 0,
      denominator: target.trials || 0,
      unit: "회",
      value: `상위 10개 밖 (최하 ${minTop !== null ? pct1(minTop) : "–"} 이하)`,
      ...linkFields(entityHref),
    });
  }
  if (comp.inclusionRate4w !== null && comp.trials4w !== null && comp.mentions4w !== null) {
    fractions.push({
      label: `1위 ${comp.name} · 전체 4주 포함률`,
      numerator: comp.mentions4w,
      denominator: comp.trials4w,
      unit: "회",
      value: `${fmtInt(comp.mentions4w)}/${fmtInt(comp.trials4w)}회 (${pct1(comp.inclusionRate4w)})`,
      ...linkFields(entityHref),
    });
  }
  if (measured.length > 0) {
    fractions.push({
      label: "이 질문에서 1위가 0회 언급된 주 채널",
      numerator: zeros.length,
      denominator: measured.length,
      unit: "채널",
      value: `${zeros.length}/${measured.length}개 채널`,
      ...linkFields(entityHref),
    });
  } else if (digestTotal > 0) {
    fractions.push({
      label: `실제 AI 답변에서 1위 ${comp.name} 언급`,
      numerator: digestMentions,
      denominator: digestTotal,
      unit: "답변",
      value: `${digestMentions}/${digestTotal}답변`,
      ...linkFields(questionHref),
    });
  }
  if (topDomain && tilt) {
    fractions.push({
      label: `빈자리 최다 인용 도메인 · ${topDomain.domain} (${topDomain.typeLabel})`,
      numerator: topDomain.count,
      denominator: tilt.totalResponses,
      unit: "답변",
      value: `${topDomain.count}/${tilt.totalResponses}답변 · ${topDomain.channels.join("·")}`,
      ...linkFields(week.editionHref ?? questionHref),
    });
  }

  const domainLine = tilt
    ? tilt.domains
        .slice(0, 4)
        .map((item) => `${item.domain}(${item.count}답변: ${item.channels.slice(0, 3).join("·")})`)
        .join(" · ")
    : "";
  const strongLine = strong
    ? ` 같은 1위가 “${strong.text}” 질문에서는 ${strong.inclusionRate !== null ? pct1(strong.inclusionRate) : "–"}(${strong.mentions}/${strong.trials}회)로 독점에 가깝습니다.`
    : "";
  const gapLine =
    target.inclusionRate !== null
      ? `4주 ${target.trials}회 중 ${target.mentions}회(${pct1(target.inclusionRate)})만 언급됐고${measured.length > 0 ? ` 주 채널 ${measured.length}개 중 ${zeros.length}개에서 0회` : ""}`
      : `4주 포함률 상위 10개 질문에 들지 못했고(최하 ${minTop !== null ? pct1(minTop) : "–"} 이하)${digestTotal > 0 ? `, 같은 주 실제 AI 답변 ${digestTotal}개 중 1위 언급은 ${digestMentions}개` : ""}`;

  const title =
    target.inclusionRate !== null
      ? `종합 1위 ${comp.name}, “${target.text}” 질문에서는 4주 ${target.trials}회 중 ${target.mentions}회(${pct1(target.inclusionRate)})만 언급${measured.length > 0 ? ` — 주 채널 ${measured.length}개 중 ${zeros.length}개 0회` : ""}`
      : `종합 1위 ${comp.name}는 “${target.text}” 질문의 4주 포함률 상위 10개에 없습니다 — 실제 AI 답변 ${digestTotal}개 중 언급 ${digestMentions}개`;
  const body = `${comp.name}의 전체 4주 포함률은 ${comp.inclusionRate4w !== null ? pct1(comp.inclusionRate4w) : "–"}${comp.mentions4w !== null && comp.trials4w !== null ? `(${fmtInt(comp.mentions4w)}/${fmtInt(comp.trials4w)}회)` : ""}이지만 “${target.text}”에서는 ${gapLine}.${strongLine}${
    domainLine ? ` 이 질문의 실제 AI 답변 ${digestTotal}개 중 출처를 단 답변은 ${tilt?.citedResponses ?? 0}개이고, 빈자리를 채운 인용 도메인은 ${domainLine}입니다.` : ""
  }${secondDomain ? ` 1위 브랜드의 도메인은 이 질문의 인용 목록에 없습니다.` : ""}`;

  const links: { label: string; href: string }[] = [
    { label: `질문 “${target.text}”`, href: questionHref },
    { label: `${comp.name} 엔티티 페이지`, href: entityHref },
    { label: `${d.category.name} 업종 페이지`, href: categoryHref },
  ];
  if (week.editionHref) links.push({ label: `${week.weekLabel} 에디션`, href: week.editionHref });

  return {
    id: "zero-mention-gap",
    no: "역설 01",
    kicker: "무주공산 역설 · Zero-Mention Gap",
    title,
    short: `1위 ${comp.name} ${target.inclusionRate !== null ? `${pct1(target.inclusionRate)} (${target.mentions}/${target.trials}회)` : "상위 10개 밖"} · 빈자리 ${topDomain ? `${topDomain.domain} ${topDomain.count}/${digestTotal}답변` : "–"}`,
    place: comp.name,
    body,
    weekStart: week.weekStart,
    weekLabel: week.weekLabel,
    fractions,
    evidence: `GET /entities/{id}/overview → questions[].inclusion_rate_4w·models × GET /questions/{slug}/results → responses[].citations·entities (${target.slug})`,
    links,
  };
}

/* ── 역설 2. 공식 사이트 실종 역설 (External Citation Skew) ── */
interface BrandSkew {
  name: string;
  href: string;
  website: string | null;
  total: number;
  own: number;
  ownDomain: string | null;
  external: number;
  platform: number;
  platformLabel: string;
  topSources: { domain: string; answers: number; typeLabel: string }[];
  citedAnswers: number | null;
}

const PLATFORM_TYPES = new Set(["portal", "community", "social", "directory"]);

function computeSkew(
  view: NonNullable<DiagnosisResponse["competitor"]> | NonNullable<DiagnosisResponse["runnerUp"]>,
): BrandSkew {
  const sources = view.sources;
  const total = sources.reduce((sum, item) => sum + item.answers, 0);
  const website = view.website ? view.website.replace(/^https?:\/\//, "").replace(/\/$/, "").toLowerCase() : null;
  let own = 0;
  let ownDomain: string | null = null;
  if (website) {
    for (const source of sources) {
      const domain = source.domain.toLowerCase();
      if (domain === website || domain.endsWith(`.${website}`) || website.endsWith(`.${domain}`)) {
        own += source.answers;
        ownDomain = source.domain;
      }
    }
  }
  const platform = sources.filter((item) => PLATFORM_TYPES.has(item.type)).reduce((sum, item) => sum + item.answers, 0);
  return {
    name: view.name,
    href: view.href,
    website,
    total,
    own,
    ownDomain,
    external: Math.max(0, total - own),
    platform,
    platformLabel: "포털·블로그·커뮤니티·디렉터리",
    topSources: sources
      .filter((item) => item.answers > 0)
      .slice(0, 4)
      .map((item) => ({ domain: item.domain, answers: item.answers, typeLabel: item.typeLabel })),
    citedAnswers: view.citedAnswers,
  };
}

function externalCitationSkew(d: DiagnosisResponse, week: WeekMeta): Anomaly | null {
  const topView = d.competitor;
  if (!topView || topView.sources.length === 0) return null;
  const top = computeSkew(topView);
  if (top.total === 0) return null;
  const runner = d.runnerUp && d.runnerUp.sources.length > 0 ? computeSkew(d.runnerUp) : null;
  const sourcesHref = genrankSourcesUrl;
  const categoryHref = genrankCategoryUrl(d.category.key);

  const topShare = top.own / top.total;
  const externalShare = top.external / top.total;
  const platformShare = top.platform / top.total;

  const runnerLine = runner
    ? runner.ownDomain
      ? ` 2위 ${runner.name}는 자사 도메인 ${runner.ownDomain}이 ${runner.own}/${runner.total}답변(${pct1(runner.own / runner.total)})에 인용됩니다.`
      : ` 2위 ${runner.name}는 자사 도메인 인용 ${runner.own}/${runner.total}답변(${pct1(runner.own / runner.total)})${runner.website ? ` — 공식 사이트 ${runner.website}` : " — 공식 사이트 없음"}입니다.`
    : "";
  const websiteLine = top.website
    ? top.ownDomain
      ? `공식 사이트 ${top.website}가 ${top.own}답변에 인용됐습니다`
      : `공식 사이트 ${top.website}는 4주 인용 ${top.own}/${top.total}답변(${pct1(topShare)})에 그쳤습니다`
    : "GenRank에 저장된 공식 웹사이트가 없어(website=null) 인용 출처가 모두 제3자 도메인입니다";
  const sourceLine = top.topSources.map((item) => `${item.domain} ${item.answers}답변(${item.typeLabel})`).join(" · ");

  const fractions: AnomalyFraction[] = [
    {
      label: `1위 ${top.name} 자사 도메인 인용`,
      numerator: top.own,
      denominator: top.total,
      unit: "답변",
      value: `${top.own}/${top.total}답변 (${pct1(topShare)})`,
      ...linkFields(top.href),
    },
    {
      label: `1위 ${top.name} 외부 도메인 의존`,
      numerator: top.external,
      denominator: top.total,
      unit: "답변",
      value: `${top.external}/${top.total}답변 (${pct1(externalShare)})`,
      ...linkFields(sourcesHref),
    },
    {
      label: `${top.platformLabel} 의존`,
      numerator: top.platform,
      denominator: top.total,
      unit: "답변",
      value: `${top.platform}/${top.total}답변 (${pct1(platformShare)})`,
      ...linkFields(week.editionHref ?? categoryHref),
    },
  ];
  if (runner) {
    fractions.push({
      label: `2위 ${runner.name} 자사 도메인 인용`,
      numerator: runner.own,
      denominator: runner.total,
      unit: "답변",
      value: `${runner.own}/${runner.total}답변 (${pct1(runner.own / runner.total)})`,
      ...linkFields(runner.href),
    });
  }

  const links: { label: string; href: string }[] = [
    { label: `${top.name} 엔티티 페이지`, href: top.href },
    { label: "GenRank 전체 인용 출처", href: sourcesHref },
    { label: `${d.category.name} 업종 페이지`, href: categoryHref },
  ];
  if (runner) links.push({ label: `2위 ${runner.name} 엔티티 페이지`, href: runner.href });
  if (week.editionHref) links.push({ label: `${week.weekLabel} 에디션`, href: week.editionHref });

  return {
    id: "external-citation-skew",
    no: "역설 02",
    kicker: "공식 사이트 실종 역설 · External Citation Skew",
    title: `${josa(`1위 ${top.name}`, "을를")} 언급한 AI 답변의 인용 출처 ${top.total}건 중 자사 도메인 ${top.own}건(${pct1(topShare)}) — 외부 도메인 ${top.external}건(${pct1(externalShare)})에 의존${runner ? ` · 2위 ${runner.name} 자사 도메인 ${runner.own}/${runner.total}(${pct1(runner.own / runner.total)})` : ""}`,
    short: `1위 자사 도메인 ${top.own}/${top.total}(${pct1(topShare)}) · 외부 ${top.external}/${top.total}(${pct1(externalShare)})${runner ? ` · 2위 자사 ${runner.own}/${runner.total}(${pct1(runner.own / runner.total)})` : ""}`,
    place: top.name,
    body: `${josa(`1위 ${top.name}`, "을를")} 언급한 답변에서 실제로 인용된 출처 상위 ${topView.sources.length}개의 답변 수 합은 ${top.total}건입니다. ${websiteLine}. 상위 출처는 ${sourceLine}.${runnerLine} 같은 업종에서 1위와 2위의 차이는 콘텐츠 품질이 아니라 "AI가 어느 도메인을 출처로 다는가"에서 갈립니다.`,
    weekStart: week.weekStart,
    weekLabel: week.weekLabel,
    fractions,
    evidence: `GET /entities/{id}/overview → sources[].type·answers · entity.website·site.cited_answers (1위·2위 overview 교차 집계)`,
    links,
  };
}

/* ── 역설 3. 채널 불일치 역설 (Channel Split) ── */
function channelSplit(d: DiagnosisResponse, week: WeekMeta): Anomaly | null {
  const digests = d.questionDigests ?? [];
  interface SplitQuestion {
    digest: QuestionDigest;
    distinct: number;
    channelsWithEntity: number;
    leaders: { channel: string; brand: string }[];
  }
  const splits: SplitQuestion[] = [];
  for (const digest of digests) {
    const leaders: { channel: string; brand: string }[] = [];
    const seen = new Set<string>();
    for (const response of digest.responses) {
      const first = response.entityNames?.[0];
      if (!first) continue;
      leaders.push({ channel: channelMeta(response.model_id, response.modelName).short, brand: first });
      seen.add(normName(first));
    }
    if (leaders.length >= 2 && seen.size >= 2) {
      splits.push({ digest, distinct: seen.size, channelsWithEntity: leaders.length, leaders });
    }
  }
  splits.sort((a, b) => b.distinct - a.distinct || b.channelsWithEntity - a.channelsWithEntity || b.digest.responses.length - a.digest.responses.length);
  const best = splits[0] ?? null;

  // 같은 업종 인용 출처 유형(citations.types[].by_model)에서 채널 간 비율 격차가 가장 큰 유형
  const answers = d.citations.answers.filter((a) => a.answers > 0);
  let typeGap: {
    type: string;
    label: string;
    max: { short: string; responses: number; answers: number; share: number };
    min: { short: string; responses: number; answers: number; share: number };
    gapPp: number;
  } | null = null;
  if (answers.length >= 2) {
    for (const type of d.citations.types) {
      if (type.type === "other") continue;
      const rows: { short: string; responses: number; answers: number; share: number }[] = [];
      for (const answer of answers) {
        const hit = type.byModel.find((m) => m.model_id === answer.model_id);
        const responses = hit?.responses ?? 0;
        rows.push({ short: answer.short, responses, answers: answer.answers, share: responses / answer.answers });
      }
      if (!rows.some((row) => row.responses > 0)) continue;
      const max = rows.reduce((a, b) => (b.share > a.share ? b : a));
      const min = rows.reduce((a, b) => (b.share < a.share ? b : a));
      const gapPp = Math.round((max.share - min.share) * 100);
      if (!typeGap || gapPp > typeGap.gapPp) {
        typeGap = { type: type.type, label: citationTypeLabel(type.type), max, min, gapPp };
      }
    }
  }
  if (!best && !typeGap) return null;

  const categoryHref = genrankCategoryUrl(d.category.key);
  const weekHref = week.editionHref ?? categoryHref;
  const fractions: AnomalyFraction[] = [];
  const links: { label: string; href: string }[] = [];

  if (best) {
    const leaderLineParts = best.leaders.slice(0, 6).map((item) => `${item.channel}→${item.brand}`);
    const leaderLine = leaderLineParts.join(" · ");
    const lastLeaderBrand = best.leaders[Math.min(best.leaders.length, 6) - 1]?.brand ?? "";
    fractions.push({
      label: `같은 질문에서 서로 다른 1순위 브랜드`,
      numerator: best.distinct,
      denominator: best.channelsWithEntity,
      unit: "채널",
      value: `${best.distinct}/${best.channelsWithEntity}채널`,
      ...linkFields(genrankQuestionUrl(best.digest.slug)),
    });
    links.push({ label: `질문 “${best.digest.text}”`, href: genrankQuestionUrl(best.digest.slug) });
    if (typeGap) {
      fractions.push({
        label: `${typeGap.label} 인용 최다 · ${typeGap.max.short}`,
        numerator: typeGap.max.responses,
        denominator: typeGap.max.answers,
        unit: "답변",
        value: `${typeGap.max.responses}/${typeGap.max.answers}답변 (${Math.round(typeGap.max.share * 100)}%)`,
        ...linkFields(weekHref),
      });
      fractions.push({
        label: `${typeGap.label} 인용 최소 · ${typeGap.min.short}`,
        numerator: typeGap.min.responses,
        denominator: typeGap.min.answers,
        unit: "답변",
        value: `${typeGap.min.responses}/${typeGap.min.answers}답변 (${Math.round(typeGap.min.share * 100)}%)`,
        ...linkFields(weekHref),
      });
      fractions.push({
        label: "채널 간 격차",
        numerator: typeGap.gapPp,
        denominator: 100,
        unit: "%p",
        value: `${typeGap.gapPp}%p`,
        ...linkFields(weekHref),
      });
    }
    links.push({ label: `${d.category.name} 업종 페이지`, href: categoryHref });
    if (week.editionHref) links.push({ label: `${week.weekLabel} 에디션`, href: week.editionHref });
    links.push({ label: "GenRank 전체 인용 출처", href: genrankSourcesUrl });

    return {
      id: "channel-split",
      no: "역설 03",
      kicker: "채널 불일치 역설 · Channel Split",
      title: `같은 질문 “${best.digest.text}”에서 AI 채널 ${best.channelsWithEntity}개가 서로 다른 ${best.distinct}개 브랜드를 1순위로 언급${typeGap ? ` — ${typeGap.label} 인용률은 ${typeGap.max.short} ${Math.round(typeGap.max.share * 100)}% vs ${typeGap.min.short} ${Math.round(typeGap.min.share * 100)}% (${typeGap.gapPp}%p)` : ""}`,
      short: `${best.channelsWithEntity}개 채널이 ${best.distinct}개 브랜드를 1순위로${typeGap ? ` · ${typeGap.label} 인용 ${typeGap.gapPp}%p 격차` : ""}`,
      place: best.leaders[0]?.brand ?? null,
      body: `같은 질문에 대한 2026-52주 실제 AI 답변에서 채널별 1순위 브랜드는 ${leaderLine}${josaRo(lastLeaderBrand)} 갈렸습니다.${
        typeGap
          ? ` 업종 전체 인용 출처 유형으로 보면 ${josa(typeGap.label, "을를")} 인용한 답변 비율이 ${typeGap.max.short} ${typeGap.max.responses}/${typeGap.max.answers}(${Math.round(typeGap.max.share * 100)}%)와 ${typeGap.min.short} ${typeGap.min.responses}/${typeGap.min.answers}(${Math.round(typeGap.min.share * 100)}%)로 ${typeGap.gapPp}%p 벌어집니다.`
          : ""
      } 종합 순위표 하나로는 보이지 않는 채널별 차이입니다.`,
      weekStart: week.weekStart,
      weekLabel: week.weekLabel,
      fractions,
      evidence: `GET /questions/{slug}/results → responses[].entities (채널별 1순위) × GET /categories/{key}/citations → types[].by_model ÷ answers[] (채널별 유형 인용률)`,
      links,
    };
  }

  // 채널별 1순위 비교가 없으면 유형 격차만으로 카드를 만든다.
  if (!typeGap) return null;
  return {
    id: "channel-split",
    no: "역설 03",
    kicker: "채널 불일치 역설 · Channel Split",
    title: `같은 업종 질문에서 ${typeGap.label} 인용률이 채널마다 갈립니다 — ${typeGap.max.short} ${Math.round(typeGap.max.share * 100)}% vs ${typeGap.min.short} ${Math.round(typeGap.min.share * 100)}% (${typeGap.gapPp}%p)`,
    short: `${typeGap.label} 인용 ${typeGap.max.short} ${typeGap.max.responses}/${typeGap.max.answers} vs ${typeGap.min.short} ${typeGap.min.responses}/${typeGap.min.answers} (${typeGap.gapPp}%p)`,
    place: null,
    body: `${josa(typeGap.label, "을를")} 인용한 답변 비율이 ${typeGap.max.short} ${typeGap.max.responses}/${typeGap.max.answers}(${Math.round(typeGap.max.share * 100)}%)와 ${typeGap.min.short} ${typeGap.min.responses}/${typeGap.min.answers}(${Math.round(typeGap.min.share * 100)}%)로 ${typeGap.gapPp}%p 벌어집니다.`,
    weekStart: week.weekStart,
    weekLabel: week.weekLabel,
    fractions: [
      {
        label: `${typeGap.label} 인용 최다 · ${typeGap.max.short}`,
        numerator: typeGap.max.responses,
        denominator: typeGap.max.answers,
        unit: "답변",
        value: `${typeGap.max.responses}/${typeGap.max.answers}답변 (${Math.round(typeGap.max.share * 100)}%)`,
        ...linkFields(weekHref),
      },
      {
        label: `${typeGap.label} 인용 최소 · ${typeGap.min.short}`,
        numerator: typeGap.min.responses,
        denominator: typeGap.min.answers,
        unit: "답변",
        value: `${typeGap.min.responses}/${typeGap.min.answers}답변 (${Math.round(typeGap.min.share * 100)}%)`,
        ...linkFields(weekHref),
      },
      {
        label: "채널 간 격차",
        numerator: typeGap.gapPp,
        denominator: 100,
        unit: "%p",
        value: `${typeGap.gapPp}%p`,
        ...linkFields(weekHref),
      },
    ],
    evidence: `GET /categories/{key}/citations → types[].by_model ÷ answers[]`,
    links: [
      { label: `${d.category.name} 업종 페이지`, href: categoryHref },
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
    ],
  };
}

/** 선택한 업종 진단에서 실측 역설 3종을 계산한다. */
export function buildAnomalies(diagnosis: DiagnosisResponse): Anomaly[] {
  const week = weekMeta(diagnosis);
  return [zeroMentionGap(diagnosis, week), externalCitationSkew(diagnosis, week), channelSplit(diagnosis, week)].filter(
    (item): item is Anomaly => Boolean(item),
  );
}

/** 대시보드/테스트용 — 엔티티 링크가 GenRank 주소인지 확인한다. */
export function brandHref(slug: string): string {
  return genrankEntityUrl(slug);
}
