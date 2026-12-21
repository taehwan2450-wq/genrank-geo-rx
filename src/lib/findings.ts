import { fmtInt, fmtPct } from "./labels";
import {
  genrankCategoryUrl,
  genrankDisplayPath,
  genrankEntityUrl,
  genrankQuestionUrl,
  genrankSourcesUrl,
  genrankWeekUrl,
} from "./links";
import type { DiagnosisResponse } from "./types";
import { measurementWeek } from "./week";
import { josa } from "./lab";

/**
 * "이 서비스가 아니면 알 수 없던 사실" — GenRank의 여러 응답(rankings · matrix · citations · graph)을
 * 교차 계산해서 얻은 발견을 근거 수치·API 근거·GenRank 원문 링크와 함께 만든다.
 * GenRank.com 화면에 그대로 있는 값(순위표·언급률)을 다시 그리는 것이 아니라,
 * 두 개 이상의 응답을 맞대어야 보이는 사실만 담는다.
 *
 * v6: 모든 실측 수치(FindingMetric)마다 그 수치가 나온 GenRank.com 원문 페이지
 *     (/ko-kr/c/… 업종 · /ko-kr/q/… 질문 · /ko-kr/e/… 브랜드 · /ko-kr/w/… 에디션) 직접 링크를 붙인다.
 */
export interface FindingMetric {
  label: string;
  value: string;
  /** 이 수치가 나온 GenRank.com 원문 페이지 (수치 바로 옆에 붙는 직접 링크) */
  href?: string;
  /** 화면에 표시할 주소 경로 (예: /ko-kr/e/서울대학교치과병원) */
  path?: string;
}

export interface FindingEvidence {
  /** 근거가 된 GenRank API v2 응답 (예: GET /categories/{key}/citations → answers) */
  source: string;
  detail: string;
}

export interface FindingLink {
  label: string;
  href: string;
}

export interface Finding {
  id: string;
  /** 짧은 분류 라벨 (예: "출처 인용률 격차") */
  kicker: string;
  /** 첫 화면 상단 한 줄 요약 (수치 + 링크와 함께 보여 준다) */
  short?: string;
  title: string;
  body: string;
  metrics: FindingMetric[];
  evidence: FindingEvidence[];
  links: FindingLink[];
}

function pct(ratio: number): string {
  return fmtPct(ratio, 0);
}

/** GenRank 원문 주소를 링크 필드로 바꾼다. 표시 경로는 사람이 읽을 수 있게 디코드한다. */
function linkTo(href: string | null | undefined): { href?: string; path?: string } {
  if (!href) return {};
  return { href, path: genrankDisplayPath(href) };
}

/** 이름 → GenRank 브랜드(엔티티) slug. 순위표(rankings)와 4주 매트릭스(matrix)에서 찾는다. */
function brandSlugLookup(d: DiagnosisResponse): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of d.rankings.rows) {
    if (row.name && row.slug) map.set(row.name, row.slug);
  }
  for (const row of d.matrix.rows) {
    if (row.name && row.slug && !map.has(row.name)) map.set(row.name, row.slug);
  }
  return map;
}

function brandLink(byName: Map<string, string>, name: string | null | undefined): { href?: string; path?: string } {
  if (!name) return {};
  const slug = byName.get(name);
  return slug ? linkTo(genrankEntityUrl(slug)) : {};
}

/* ── v7-1. 1위가 비어 있는 질문 (Zero-Mention Gap) — entities/{id}/overview.questions ── */
function zeroMentionGapFinding(d: DiagnosisResponse): Finding | null {
  const pct1 = (ratio: number) => fmtPct(ratio, 1);
  const comp = d.competitor;
  if (!comp) return null;
  const activeWeak = comp.weakQuestions.filter((q) => q.active && q.inCategory !== false);
  if (activeWeak.length === 0) return null;
  // 수치가 있는 빈 질문을 먼저(가장 낮은 포함률부터), 없으면 상위 10개 밖 질문을 쓴다.
  const numeric = activeWeak.filter((q) => q.inclusionRate !== null).sort((a, b) => (a.inclusionRate ?? 1) - (b.inclusionRate ?? 1));
  const target = numeric[0] ?? activeWeak.find((q) => q.inclusionRate === null) ?? activeWeak[0];
  if (!target) return null;

  const week = measurementWeek(d.meta.weekStart);
  const entityLink = linkTo(comp.href);
  const questionLink = linkTo(target.href);
  const measuredChannels = target.channels.filter((c) => c.trials > 0).length;
  const strong = comp.strongQuestions[0] ?? null;
  const minTop = Math.min(...comp.questions.map((q) => (q.inclusionRate === null ? 1 : q.inclusionRate)));
  const totalTrialsAll = comp.trials4w ?? null;
  const totalMentionsAll = comp.mentions4w ?? null;

  if (target.inclusionRate !== null) {
    const rate = target.inclusionRate;
    return {
      id: "zero-mention-gap",
      kicker: "1위가 비어 있는 질문 (Zero-Mention Gap)",
      short: `1위 ${comp.name}, “${target.text.slice(0, 18)}” 질문 ${pct1(rate)} (${target.mentions}/${target.trials}) · ${target.zeroChannels}개 채널 0회`,
      title: `종합 1위 ${comp.name}도 “${target.text}” 질문에서는 4주 ${target.trials}회 중 ${target.mentions}회(${pct1(rate)})만 언급 — 주 채널 ${measuredChannels}개 중 ${target.zeroChannels}개에서 0회`,
      body: `${comp.name}의 4주 전체 포함률은 ${comp.inclusionRate4w !== null ? pct1(comp.inclusionRate4w) : "–"}${totalMentionsAll !== null && totalTrialsAll !== null ? `(${fmtInt(totalMentionsAll)}/${fmtInt(totalTrialsAll)}회)` : ""}이지만 질문별로는 다릅니다.${
        strong ? ` “${strong.text}” 같은 질문에서는 ${strong.inclusionRate !== null ? pct1(strong.inclusionRate) : "–"}로 독점에 가깝지만,` : ""
      } “${target.text}”에서는 ${pct1(rate)}에 그칩니다${target.zeroChannels > 0 ? `(주 채널 ${measuredChannels}개 중 ${target.zeroChannels}개 채널 0회)` : ""}. 1위가 이 질문에서 비어 있다는 뜻이라, 내 초안이 이 질문에 직접 답하면 경쟁 상대가 없는 자리에 먼저 들어갈 수 있습니다.`,
      metrics: [
        { label: `1위 ${comp.name} 이 질문 4주 포함률`, value: `${pct1(rate)} (${target.mentions}/${target.trials}회)`, ...questionLink },
        { label: "0회인 주 채널", value: `${target.zeroChannels}/${measuredChannels}개 채널`, ...entityLink },
        { label: `1위 전체 4주 포함률`, value: comp.inclusionRate4w !== null ? `${pct1(comp.inclusionRate4w)}` : "–", ...entityLink },
      ],
      evidence: [
        {
          source: "GET /entities/{id}/overview → questions[].inclusion_rate_4w·models",
          detail: `${comp.name} 엔티티 개요의 4주 질문 ${comp.questionsScored ?? comp.questions.length}개(상위 10개) 중 이 질문 포함률 ${pct1(rate)} · 모델 언급 ${target.trials}회 중 ${target.mentions}회 · 주 채널 ${measuredChannels}개 중 ${target.zeroChannels}개 0회`,
        },
      ],
      links: [
        { label: `질문 “${target.text}”`, href: target.href },
        { label: `${comp.name} 엔티티 페이지`, href: comp.href },
        { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
        ...(week ? [{ label: `${week.isoLabel} 에디션`, href: genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key) }] : []),
      ],
    };
  }

  // 상위 10개 질문 밖(포함률 수치 없음) 질문을 빈 질문으로 제시
  const minTopPct = pct1(minTop);
  return {
    id: "zero-mention-gap",
    kicker: "1위가 비어 있는 질문 (Zero-Mention Gap)",
    short: `1위 ${comp.name}의 4주 포함률 상위 10개 밖 — “${target.text.slice(0, 18)}” 질문`,
    title: `종합 1위 ${comp.name}의 4주 포함률 상위 10개 질문에도 “${target.text}”가 없습니다 — 1위가 가장 비어 있는 업종 활성 질문`,
    body: `${comp.name}의 4주 포함률은 ${comp.inclusionRate4w !== null ? pct1(comp.inclusionRate4w) : "–"}${totalMentionsAll !== null && totalTrialsAll !== null ? `(${fmtInt(totalMentionsAll)}/${fmtInt(totalTrialsAll)}회)` : ""}, 질문 ${comp.questionsScored ?? comp.questions.length}개에서 측정됐습니다. GenRank 엔티티 개요의 질문별 포함률 상위 10개 중 가장 낮은 값이 ${minTopPct}인데, “${target.text}”는 그 10개에 들지 못했습니다(4주 포함률 ${minTopPct} 이하로 추정).${
        strong ? ` 반대로 “${strong.text}”에서는 ${strong.inclusionRate !== null ? pct1(strong.inclusionRate) : "–"}로 압도적입니다.` : ""
      } 1위가 정면으로 답하지 않는 질문이므로 새 브랜드가 먼저 자리를 잡을 수 있습니다.`,
    metrics: [
      { label: `1위 ${comp.name} 이 질문 포함률`, value: `상위 10개 밖 (≤${minTopPct})`, ...questionLink },
      { label: "상위 10개 질문 최하 포함률", value: minTopPct, ...entityLink },
      { label: `1위 전체 4주 포함률`, value: comp.inclusionRate4w !== null ? `${pct1(comp.inclusionRate4w)}` : "–", ...entityLink },
    ],
    evidence: [
      {
        source: "GET /entities/{id}/overview → questions[] (상위 10개) × GET /categories/{key}/questions",
        detail: `${comp.name}의 4주 질문별 포함률 상위 10개에 이 업종 활성 질문 “${target.text}”가 없음 — 포함률 상위 10개 최하값 ${minTopPct}`,
      },
    ],
    links: [
      { label: `질문 “${target.text}”`, href: target.href },
      { label: `${comp.name} 엔티티 페이지`, href: comp.href },
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(week ? [{ label: `${week.isoLabel} 에디션`, href: genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key) }] : []),
    ],
  };
}

/* ── v7-2. 1위 경쟁사 인용 출처 스택 역설계 (entities/{id}/overview.sources × runnerUp.site) ── */
function competitorSourceStackFinding(d: DiagnosisResponse): Finding | null {
  const comp = d.competitor;
  if (!comp || comp.sources.length === 0) return null;
  const top = comp.sources.slice(0, 3);
  const run = d.runnerUp;
  const runOwn = run?.website ? run.sources.find((s) => s.domain === run.website || s.domain.endsWith(`.${run.website}`) || run.website!.endsWith(`.${s.domain}`)) ?? null : null;
  const runLine = run
    ? runOwn
      ? `2위 ${run.name}는 자사 사이트 ${runOwn.domain}이 ${runOwn.answers}답변에 인용됩니다`
      : run.citedAnswers !== null
        ? `2위 ${run.name}는 자사 사이트 인용 ${run.citedAnswers}답변${run.website ? ` (${run.website})` : ""}`
        : `2위 ${run.name}는 자사 사이트 인용 0답변`
    : "";
  const topOwnLine = comp.citedAnswers === 0
    ? `1위 ${comp.name}의 공식 사이트${comp.website ? ` ${comp.website}` : ""}는 4주 인용 0답변`
    : comp.website
      ? `1위 ${comp.name}의 공식 사이트 ${comp.website}는 4주 인용 ${comp.citedAnswers ?? "–"}답변`
      : `1위 ${comp.name}는 GenRank에 저장된 공식 웹사이트가 없어 인용 출처 ${comp.sources.length}개가 모두 제3자 도메인`;
  const entityLink = linkTo(comp.href);
  const sourcesLink = linkTo(genrankSourcesUrl);
  const topQuestion = d.questions[0];

  return {
    id: "competitor-source-stack",
    kicker: "1위 경쟁사 인용 출처 역설계",
    short: `1위 ${comp.name} 인용 출처: ${top.map((s) => `${s.domain} ${s.answers}`).join(" · ")}답변`,
    title: `1위 ${josa(comp.name, "이가")} AI에 불릴 때 인용되는 출처 Top ${top.length}: ${top.map((s) => `${s.domain}(${s.answers}답변·${s.surfaces}채널)`).join(" · ")}${runLine ? ` — ${runLine}` : ""}`,
    body: `${comp.name}를 언급한 답변에서 실제로 인용된 출처 ${comp.sources.length}개(상위 10개)입니다. ${topOwnLine}.${
      comp.website === null && comp.sources.every((s) => !s.domain.includes(comp.name)) ? " 인용은 모두 블로그·디렉터리·뉴스 같은 제3자 도메인에서 일어납니다." : ""
    }${runLine ? ` ${runLine} — 1위는 제3자 출처에 기대고, 2위는 자기 사이트가 직접 인용되는 구조인지 이 표로 확인했습니다.` : ""} 내 초안이 이 도메인 유형 중 어디에 올라갈 수 있는지 정하고 글을 쓰면 인용될 자리가 분명해집니다.`,
    metrics: [
      ...top.slice(0, 2).map((s, index) => ({
        label: `${s.domain} (${s.typeLabel})`,
        value: `${s.answers}답변 · ${s.questions}질문 · ${s.surfaces}채널`,
        ...(index === 0 ? entityLink : sourcesLink),
      })),
      {
        label: run && runOwn ? `2위 ${run.name} 자사 사이트` : comp.website ? `1위 ${comp.name} 공식 사이트 인용` : "1위 공식 웹사이트",
        value: run && runOwn ? `${runOwn.domain} ${runOwn.answers}답변` : comp.website ? `${comp.website} · ${comp.citedAnswers ?? "–"}답변` : "GenRank에 없음(null)",
        ...(run && runOwn ? linkTo(run.href) : entityLink),
      },
    ],
    evidence: [
      {
        source: "GET /entities/{id}/overview → sources[]·site.cited_answers × runner-up overview",
        detail: `${comp.name}를 언급한 답변의 인용 출처 상위 ${top.length}개(답변·질문·채널 수) · 자사 사이트 인용 ${comp.citedAnswers ?? "–"}답변${run ? ` · 2위 ${run.name} 자사 사이트 인용 ${run.citedAnswers ?? "–"}답변` : ""}`,
      },
    ],
    links: [
      { label: `${comp.name} 엔티티 페이지`, href: comp.href },
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
      ...(run ? [{ label: `2위 ${run.name} 엔티티 페이지`, href: run.href }] : []),
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
    ],
  };
}

/* ── v7-3. AI 채널마다 다른 인용 출처 유형 (citations.types[].by_model × answers) ── */
function channelCitationTypeFinding(d: DiagnosisResponse): Finding | null {
  const mix = (d.channelCitationMix ?? []).filter((m) => m.citedAnswers > 0);
  if (mix.length < 2) return null;
  const typed = mix.filter((m) => m.types.length > 0);
  if (typed.length < 2) return null;
  const withText = typed.map((m) => ({
    ...m,
    summary: m.types
      .slice(0, 2)
      .map((t) => `${t.label} ${t.responses}`)
      .join("·"),
  }));
  const topByType = (type: string) =>
    [...mix].sort((a, b) => (b.types.find((t) => t.type === type)?.responses ?? 0) - (a.types.find((t) => t.type === type)?.responses ?? 0))[0];
  const portalChampion = topByType("portal");
  const directoryChampion = topByType("directory");
  const publicChampion = topByType("public");
  const portalResp = portalChampion?.types.find((t) => t.type === "portal")?.responses ?? 0;
  const dirResp = directoryChampion?.types.find((t) => t.type === "directory")?.responses ?? 0;
  const pubResp = publicChampion?.types.find((t) => t.type === "public")?.responses ?? 0;
  const distinctFirst = new Set(typed.map((m) => m.types[0]?.type)).size;
  const week = measurementWeek(d.meta.weekStart);
  const categoryLink = linkTo(genrankCategoryUrl(d.category.key));
  const weekLink = linkTo(genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key));
  const sourcesLink = linkTo(genrankSourcesUrl);
  const topQuestion = d.questions[0];
  const examples = withText
    .slice(0, 4)
    .map((m) => `${m.short} ${m.summary}`)
    .join(" / ");

  const metrics: FindingMetric[] = [];
  if (portalResp > 0 && portalChampion) {
    metrics.push({ label: `포털 인용 최다: ${portalChampion.short}`, value: `포털 ${portalResp}응답 · 인용률 ${pct(portalChampion.citeRate)}`, ...categoryLink });
  }
  if (dirResp > 0 && directoryChampion) {
    metrics.push({ label: `디렉터리 인용 최다: ${directoryChampion.short}`, value: `디렉터리 ${dirResp}응답 · 인용률 ${pct(directoryChampion.citeRate)}`, ...weekLink });
  }
  if (pubResp > 0 && publicChampion) {
    metrics.push({ label: `공공기관 인용 최다: ${publicChampion.short}`, value: `공공 ${pubResp}응답 · 인용률 ${pct(publicChampion.citeRate)}`, ...sourcesLink });
  }
  if (metrics.length === 0) return null;

  return {
    id: "channel-citation-type-mix",
    kicker: "AI 채널별 인용 출처 유형 조합",
    short: `${mix.length}개 AI 채널의 인용 출처 유형 1순위가 ${distinctFirst}가지로 갈림`,
    title: `같은 업종 질문인데 AI 채널마다 인용하는 출처 유형이 다릅니다 — ${examples}`,
    body: `인용한 답변 ${mix.reduce((s, m) => s + m.citedAnswers, 0)}건을 채널별로 쪼개면, 채널마다 실제로 달고 있는 출처 유형 조합이 다릅니다(‘기타·공식사이트’ 유형 제외). ${typed.length}개 채널 중 ${distinctFirst}개 채널은 1순위 유형부터 서로 다릅니다. 네이버 블로그(포털) 한 곳에만 쓰면 그 유형을 안 다는 채널의 답변에는 인용 출처로 잡히지 않는다는 뜻이라, 채널마다 다른 유형의 페이지(블로그·디렉터리·공공기관·커뮤니티)에 같은 표현으로 올려야 합니다.`,
    metrics,
    evidence: [
      {
        source: "GET /categories/{key}/citations → types[].by_model × answers[]",
        detail: `${mix.length}개 채널의 cited_answers ${mix.reduce((s, m) => s + m.citedAnswers, 0)}건을 유형별로 교차 집계(‘other’ 제외 시 채널별 상위 유형: ${typed.map((m) => `${m.short} ${m.types[0]?.label ?? "–"}`).join(" · ")})`,
      },
    ],
    links: [
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(week ? [{ label: `${week.isoLabel} 에디션`, href: genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key) }] : []),
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
    ],
  };
}

/* ── 1. 채널별 '출처 인용률' 격차 (citations.answers × matrix.surfaces) ── */
function citationRateFinding(d: DiagnosisResponse): Finding | null {
  const rows = d.citations.answers.filter((a) => a.answers > 0);
  if (rows.length < 2) return null;
  const withRate = rows.map((a) => ({ ...a, rate: a.citedAnswers / a.answers }));
  const max = Math.max(...withRate.map((a) => a.rate));
  const min = Math.min(...withRate.map((a) => a.rate));
  if (max - min < 0.05) return null;

  const maxRows = withRate.filter((a) => Math.abs(a.rate - max) < 1e-9);
  const minRows = withRate.filter((a) => Math.abs(a.rate - min) < 1e-9);
  const minNames = minRows.map((a) => a.short).join("·");
  const maxNames = maxRows.map((a) => a.short).join("·");
  const totalAnswers = rows.reduce((s, a) => s + a.answers, 0);
  const totalCited = rows.reduce((s, a) => s + a.citedAnswers, 0);
  const gapPp = Math.round((max - min) * 100);
  const minRow = minRows[0];
  const maxRow = maxRows[0];
  const week = measurementWeek(d.meta.weekStart);
  const topQuestion = d.questions[0];

  const categoryLink = linkTo(genrankCategoryUrl(d.category.key));
  const weekHref = genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key);
  const weekLink = linkTo(weekHref);

  return {
    id: "citation-rate-gap",
    kicker: "AI 채널별 출처 인용률 격차",
    short: `AI 채널 출처 인용률 ${pct(minRow.rate)} vs ${pct(maxRow.rate)} (${gapPp}%p 격차)`,
    title: `같은 질문에도 AI마다 출처를 다는 비율이 다릅니다 — ${minNames} ${pct(minRow.rate)} vs ${maxNames} ${pct(maxRow.rate)} (${gapPp}%p)`,
    body: `${fmtInt(totalAnswers)}개 답변 중 출처가 붙은 답변은 ${fmtInt(totalCited)}개. 출처 인용률이 낮은 ${minNames}(${minRow.citedAnswers}/${minRow.answers})에서는 브랜드 '언급'만으로 노출이 갈리고, 높은 ${maxNames}(${maxRow.citedAnswers}/${maxRow.answers})에서는 '어떤 페이지를 출처로 다는지'가 순위를 가릅니다. 같은 초안이라도 채널마다 보완할 구조가 달라야 하는 이유입니다.`,
    metrics: [
      { label: `${minRow.short} 출처 인용`, value: `${minRow.citedAnswers}/${minRow.answers} (${pct(minRow.rate)})`, ...categoryLink },
      { label: `${maxRow.short} 출처 인용`, value: `${maxRow.citedAnswers}/${maxRow.answers} (${pct(maxRow.rate)})`, ...weekLink },
      { label: "격차", value: `${gapPp}%p`, ...(weekLink.href ? weekLink : categoryLink) },
    ],
    evidence: [
      {
        source: "GET /categories/{key}/citations → answers · matrix.surfaces",
        detail: `${d.citations.answers.length}개 AI 채널의 asked/answers/cited_answers ${fmtInt(totalAnswers)}건과 채널 가중치(${d.matrix.surfaces.map((s) => `${s.short} ${s.weightPct}%`).join(" · ")})를 교차 계산`,
      },
    ],
    links: [
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(week ? [{ label: `${week.isoLabel} 에디션 (${d.category.name})`, href: genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key) }] : []),
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
    ],
  };
}

/* ── 2. 채널별 1위 불일치 (matrix × rankings) ── */
function channelLeaderFinding(d: DiagnosisResponse): Finding | null {
  const surfaces = d.matrix.surfaces;
  const rows = d.matrix.rows;
  if (surfaces.length === 0 || rows.length === 0) return null;
  const championRow = d.rankings.rows[0];
  const champion = championRow?.name ?? rows.find((r) => r.rank === 1)?.name ?? null;
  if (!champion) return null;
  const byName = brandSlugLookup(d);
  const championLink = championRow?.slug
    ? linkTo(genrankEntityUrl(championRow.slug))
    : brandLink(byName, champion);
  const categoryLink = linkTo(genrankCategoryUrl(d.category.key));
  const weekHref = genrankWeekUrl(d.meta.weekStart, d.category.key) ?? genrankCategoryUrl(d.category.key);
  const weekLink = linkTo(weekHref);
  const topQuestion = d.questions[0];

  const perChannel = surfaces.map((surface) => {
    const ranked = rows
      .map((row) => {
        const cell = row.cells.find((c) => c.model_id === surface.model_id);
        return { name: row.name, mentions: cell?.mentions ?? 0, trials: cell?.trials ?? 0, rank: row.rank ?? 99 };
      })
      .filter((x) => x.mentions > 0)
      .sort((a, b) => b.mentions - a.mentions || a.rank - b.rank);
    const top = ranked[0]?.mentions ?? 0;
    const leaders = ranked.filter((x) => x.mentions === top).map((x) => x.name);
    const trials = ranked[0]?.trials ?? 0;
    return { surface, top, leaders, trials, leaderIncluded: leaders.includes(champion) };
  });
  const divergent = perChannel.filter((c) => !c.leaderIncluded);
  if (divergent.length === 0) {
    // 6개 채널 모두 같은 1위 후보 → 대신 채널별 언급률 격차를 사실로 제시
    const rates = perChannel.map((c) => ({ ...c, rate: c.trials > 0 ? c.top / c.trials : 0 }));
    const max = rates.reduce((a, b) => (b.rate > a.rate ? b : a));
    const min = rates.reduce((a, b) => (b.rate < a.rate ? b : a));
    if (!max.trials || !min.trials) return null;
    return {
      id: "channel-leader-rate",
      kicker: "채널별 1위 언급률 격차",
      short: `1위 ${champion}도 채널 언급률 ${pct(min.rate)}~${pct(max.rate)} (${Math.round((max.rate - min.rate) * 100)}%p)`,
      title: `6개 AI 모두 1위 후보는 ${champion} — 다만 채널별 언급률은 ${pct(min.rate)}~${pct(max.rate)}로 ${Math.round((max.rate - min.rate) * 100)}%p 벌어집니다`,
      body: `${max.surface.short}에서 ${max.top}/${max.trials}회(${pct(max.rate)})로 가장 자주 불리고, ${min.surface.short}에서는 ${min.top}/${min.trials}회(${pct(min.rate)})에 그칩니다. 1위 브랜드도 특정 채널에서 약하면 그 채널을 노리는 새 브랜드가 들어갈 자리가 있습니다.`,
      metrics: [
        { label: `종합 1위 ${champion}`, value: `${championRow?.score?.toFixed(1) ?? "–"}점`, ...championLink },
        { label: `${max.surface.short} 1위 언급`, value: `${max.top}/${max.trials} (${pct(max.rate)})`, ...weekLink },
        { label: `${min.surface.short} 1위 언급`, value: `${min.top}/${min.trials} (${pct(min.rate)})`, ...categoryLink },
      ],
      evidence: [
        {
          source: "GET /categories/{key}/matrix → surfaces·rows (4주)",
          detail: `${surfaces.length}개 AI 채널 · 브랜드당 ${max.trials}회 시도 · 가중치 합 100%의 4주 언급 매트릭스`,
        },
      ],
      links: [
        ...(championRow?.slug ? [{ label: `${champion} GenRank 페이지`, href: genrankEntityUrl(championRow.slug) }] : []),
        { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
        ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
        { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
      ],
    };
  }

  const topDiv = divergent.slice(0, 2);
  const channelNames = divergent.map((c) => c.surface.short).join("·");
  const detailLine = topDiv
    .map((c) => `${c.surface.short} ${c.leaders.slice(0, 3).join("·")}${c.leaders.length > 3 ? ` 외 ${c.leaders.length - 3}` : ""} ${c.top}/${c.trials}회`)
    .join(" / ");

  return {
    id: "channel-leader-split",
    kicker: "채널별 1위 불일치",
    short: `종합 1위 ${champion}, ${divergent.length}개 채널에선 1위 아님`,
    title: `종합 1위 ${josa(champion, "이가")} 6개 AI 중 ${divergent.length}개 채널에서는 1위가 아닙니다 — ${channelNames}`,
    body: `${detailLine}. 같은 업종인데도 채널마다 1위 후보가 갈립니다. 종합 순위표만 보면 놓치는 '아직 1위가 정해지지 않은 채널'이 남아 있다는 뜻이고, 그 채널이 새 브랜드가 먼저 끼어들 자리입니다.`,
    metrics: [
      { label: `종합 1위 ${champion}`, value: `${championRow?.score?.toFixed(1) ?? "–"}점`, ...championLink },
      ...topDiv.map((c) => ({
        label: `${c.surface.short} 1위 (${c.surface.weightPct}%)`,
        value: `${c.leaders.slice(0, 2).join("·")}${c.leaders.length > 2 ? ` 외 ${c.leaders.length - 2}` : ""} · ${c.top}/${c.trials}`,
        ...brandLink(byName, c.leaders[0]),
      })),
    ],
    evidence: [
      {
        source: "GET /categories/{key}/matrix → surfaces·rows · GET /categories/{key}/rankings",
        detail: `4주 언급 매트릭스(브랜드당 ${topDiv[0].trials}회 시도)의 채널별 최다 언급 브랜드를 ${d.meta.weekStart} 기준 종합 1위(${champion})와 대조`,
      },
    ],
    links: [
      ...(championRow?.slug ? [{ label: `${champion} GenRank 페이지`, href: genrankEntityUrl(championRow.slug) }] : []),
      ...topDiv.flatMap((c) => (byName.get(c.leaders[0]) ? [{ label: `${c.leaders[0]} GenRank 페이지`, href: genrankEntityUrl(byName.get(c.leaders[0])!) }] : [])),
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
    ],
  };
}

/* ── 3. 인용 도메인 편중 (citations.domains) ── */
function citationDomainFinding(d: DiagnosisResponse): Finding | null {
  const domains = d.citations.domains.filter((x) => x.responses > 0);
  if (domains.length === 0) return null;
  const total = domains.reduce((s, x) => s + x.responses, 0);
  if (total === 0) return null;

  const rootOf = (domain: string) => {
    const parts = domain.split(".");
    return parts.length >= 2 ? parts.slice(-2).join(".") : domain;
  };
  const rootTotals = new Map<string, { responses: number; domains: string[] }>();
  for (const item of domains) {
    const root = rootOf(item.domain);
    const prev = rootTotals.get(root) ?? { responses: 0, domains: [] };
    prev.responses += item.responses;
    prev.domains.push(item.domain);
    rootTotals.set(root, prev);
  }
  const topRoot = [...rootTotals.entries()].sort((a, b) => b[1].responses - a[1].responses)[0];
  const topDomain = [...domains].sort((a, b) => b.responses - a.responses)[0];
  const topType = [...d.citations.types].filter((t) => t.responses > 0).sort((a, b) => b.share - a.share)[0];
  const top5 = [...domains].sort((a, b) => b.responses - a.responses).slice(0, 5);
  const example = topDomain.urls[0] ?? null;
  const rootShare = topRoot[1].responses / total;
  const rootName = topRoot[0] === "naver.com" ? "네이버" : topRoot[0];
  const categoryLink = linkTo(genrankCategoryUrl(d.category.key));
  const sourcesLink = linkTo(genrankSourcesUrl);
  const topQuestion = d.questions[0];

  return {
    id: "citation-domain-bias",
    kicker: "AI 인용 도메인 편중",
    short: `AI 인용 ${fmtInt(total)}건 중 ${rootName} ${fmtInt(topRoot[1].responses)}건(${pct(rootShare)}) 편중`,
    title: `AI가 인용한 출처 ${fmtInt(total)}건 중 ${rootName} 계열(${topRoot[1].domains.slice(0, 3).join("·")}${topRoot[1].domains.length > 3 ? " 외" : ""})이 ${fmtInt(topRoot[1].responses)}건(${pct(rootShare)}) — 최다 단일 도메인은 ${topDomain.domain} ${topDomain.responses}건`,
    body: `상위 5개 도메인: ${top5.map((x) => `${x.domain}(${x.responses})`).join(" · ")}. 가장 많이 인용되는 출처 유형은 ${topType?.label ?? "–"}(${topType ? pct(topType.share) : "–"})입니다. AI가 실제로 인용한 URL 중 하나는 “${example?.title ?? "제목 없음"}”(${topDomain.domain}). 내 페이지의 구조가 이 유형의 인용 형식(질문형 소제목·목록·표·수치)에 맞는지 대조해야 합니다.`,
    metrics: top5.slice(0, 3).map((x, index) => ({
      label: x.domain,
      value: `${x.responses}건 · ${x.questions}질문 · ${x.models}개 AI`,
      ...(x.domain === "genrank.com" && x.urls[0]
        ? linkTo(x.urls[0].url)
        : index === 0
          ? categoryLink
          : sourcesLink),
    })),
    evidence: [
      {
        source: "GET /categories/{key}/citations → domains·types·urls",
        detail: `도메인 ${domains.length}개 · 총 ${fmtInt(total)}회 인용 응답 · 출처 유형 ${d.citations.types.filter((t) => t.responses > 0).length}종`,
      },
    ],
    links: [
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
      ...(example ? [{ label: `실제 인용 URL 예시 (${topDomain.domain})`, href: example.url }] : []),
    ],
  };
}

/* ── 4. 채널 쏠림 브랜드 (matrix.rows) ── */
function channelSkewFinding(d: DiagnosisResponse): Finding | null {
  const surfaces = d.matrix.surfaces;
  // 고정(pinned)된 내 브랜드·순위 없는 합성 행은 제외하고 실제 순위 Top 10만 본다.
  const rows = d.matrix.rows.filter((r) => r.cells.length > 0 && r.rank !== null && !r.pinned && !r.synthetic);
  if (surfaces.length < 3 || rows.length === 0) return null;

  const stats = rows.map((row) => {
    const zeros = surfaces.filter((s) => (row.cells.find((c) => c.model_id === s.model_id)?.mentions ?? 0) === 0);
    const active = surfaces.filter((s) => (row.cells.find((c) => c.model_id === s.model_id)?.mentions ?? 0) > 0);
    return { row, zeros, active, mentions: row.total.mentions };
  });
  const skewed = [...stats].sort((a, b) => b.zeros.length - a.zeros.length || (a.row.rank ?? 99) - (b.row.rank ?? 99))[0];
  const balanced = [...stats].sort((a, b) => a.zeros.length - b.zeros.length || (a.row.rank ?? 99) - (b.row.rank ?? 99))[0];
  if (!skewed || skewed.zeros.length === 0) return null;

  const zeroNames = skewed.zeros.map((s) => s.short).join("·");
  const activeNames = skewed.active.map((s) => s.short).join("·") || "–";
  const nonzero = skewed.active.length;
  const skewedLink = skewed.row.slug ? linkTo(genrankEntityUrl(skewed.row.slug)) : {};
  const balancedLink = balanced?.row.slug ? linkTo(genrankEntityUrl(balanced.row.slug)) : {};
  const categoryLink = linkTo(genrankCategoryUrl(d.category.key));
  const topQuestion = d.questions[0];

  return {
    id: "channel-skew",
    kicker: "채널 쏠림·공백 브랜드",
    short: `${skewed.row.rank ?? "–"}위 ${skewed.row.name}, 6개 중 ${skewed.zeros.length}개 채널 4주 0회`,
    title:
      skewed.zeros.length >= 2
        ? `Top 10 중 ${skewed.row.rank ?? "–"}위 ${skewed.row.name}는 6개 AI 중 ${skewed.zeros.length}개 채널에서 4주간 0회 언급 — ${zeroNames}에서 안 보입니다`
        : `Top 10 중 ${skewed.row.rank ?? "–"}위 ${skewed.row.name}는 ${zeroNames}에서만 4주간 0회 — 나머지 ${nonzero}개 채널에서만 언급됩니다`,
    body: `${skewed.row.name}의 4주 언급은 총 ${skewed.mentions}회이고, ${activeNames}에서만 나왔습니다. 순위(${skewed.row.rank ?? "–"}위)가 높아도 노출 채널이 ${nonzero}개뿐이면 그 채널의 답변이 흔들릴 때 순위가 급락합니다. 같은 표에서 채널이 가장 고른 브랜드는 ${balanced?.row.name ?? "–"}(${surfaces.length - (balanced?.zeros.length ?? 0)}/${surfaces.length}개 채널 · ${balanced?.mentions ?? 0}회)입니다. 내 초안은 6개 채널 중 어디를 먼저 노려야 하는지 이 표로 정합니다.`.replace("입니다.내", "입니다. 내"),
    metrics: [
      { label: `${skewed.row.name} 언급 채널`, value: `${nonzero}/${surfaces.length}개`, ...skewedLink },
      { label: "0회 언급 채널", value: skewed.zeros.length > 0 ? zeroNames : "없음", ...(skewedLink.href ? skewedLink : categoryLink) },
      { label: "채널이 가장 고른 브랜드", value: `${balanced?.row.name ?? "–"} (${surfaces.length - (balanced?.zeros.length ?? 0)}/${surfaces.length})`, ...(balancedLink.href ? balancedLink : categoryLink) },
    ],
    evidence: [
      {
        source: "GET /categories/{key}/matrix → rows·cells (4주 언급 매트릭스)",
        detail: `Top ${rows.length} 브랜드 × ${surfaces.length}개 AI 채널 · 브랜드당 ${rows[0]?.total.trials ?? 0}회 시도 · 언급 0회 셀을 교차 집계`,
      },
    ],
    links: [
      ...(skewed.row.slug ? [{ label: `${skewed.row.name} GenRank 페이지`, href: genrankEntityUrl(skewed.row.slug) }] : []),
      ...(balanced?.row.slug ? [{ label: `${balanced.row.name} GenRank 페이지`, href: genrankEntityUrl(balanced.row.slug) }] : []),
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
    ],
  };
}

/* ── 5. 가장 자주 함께 언급되는 경쟁 쌍 (graph.edges) ── */
function coMentionFinding(d: DiagnosisResponse): Finding | null {
  const edges = [...d.graph.edges].sort((a, b) => b.answers - a.answers);
  if (edges.length === 0) return null;
  const top = edges[0];
  if (!top || top.answers <= 0) return null;
  const window = d.graph.window;
  const byName = brandSlugLookup(d);
  const aLink = brandLink(byName, top.a);
  const bLink = brandLink(byName, top.b);
  const categoryLink = linkTo(genrankCategoryUrl(d.category.key));
  const topQuestion = d.questions[0];

  return {
    id: "co-mention-pair",
    kicker: "동시 언급 최상위 경쟁 쌍",
    short: `${top.a} ↔ ${top.b} 동반 언급 ${top.answers}답변`,
    title: `가장 자주 함께 언급되는 브랜드 쌍은 ${top.a} ↔ ${top.b} — 답변 ${top.answers}개 · 질문 ${top.questions}개 · ${top.surfaces}개 채널`,
    body: `AI는 한 답변에서 여러 브랜드를 나란히 비교합니다. 두 브랜드가 같이 나온 답변이 ${top.answers}개·질문 ${top.questions}개라는 것은 이 질문 묶음에서 새 브랜드가 끼어들기 어렵다는 뜻입니다. 내 초안이 답하는 질문이 이 쌍의 동반 언급 질문과 겹치는지 확인하세요. (${window ? `${window.from_week} ~ ${window.to_week} · ${window.weeks}주` : "최근 4주"})`,
    metrics: [
      { label: "동반 언급 답변", value: `${top.answers}개`, ...(aLink.href ? aLink : categoryLink) },
      { label: "함께 나온 질문", value: `${top.questions}개`, ...(bLink.href ? bLink : categoryLink) },
      { label: "걸친 AI 채널", value: `${top.surfaces}개`, ...(bLink.href ? bLink : categoryLink) },
    ],
    evidence: [
      {
        source: "GET /categories/{key}/graph → edges (a·b·answers·questions·surfaces)",
        detail: `동시 언급 엣지 ${fmtInt(edges.length)}개 중 최다 answers ${top.answers}건`,
      },
    ],
    links: [
      ...(aLink.href ? [{ label: `${top.a} GenRank 페이지`, href: aLink.href }] : []),
      ...(bLink.href ? [{ label: `${top.b} GenRank 페이지`, href: bLink.href }] : []),
      { label: `${d.category.name} 업종 페이지`, href: genrankCategoryUrl(d.category.key) },
      ...(topQuestion ? [{ label: `질문 “${topQuestion.text}”`, href: genrankQuestionUrl(topQuestion.slug) }] : []),
      { label: "GenRank 전체 인용 출처", href: genrankSourcesUrl },
    ],
  };
}

/* ── 6. GenRank 자체가 AI 인용 출처로 등장 (citations.domains) ── */
function genrankCitedFinding(d: DiagnosisResponse): Finding | null {
  const item = d.citations.domains.find((x) => x.domain === "genrank.com");
  if (!item || item.responses <= 0) return null;
  const first = item.urls[0] ?? null;
  const questionUrl = item.urls.find((u) => u.url.includes("/q/"))?.url ?? null;
  const entityUrl = item.urls.find((u) => u.url.includes("/e/"))?.url ?? null;
  const firstLink = linkTo(first?.url);
  const questionLink = linkTo(questionUrl ?? first?.url);
  const entityLink = linkTo(entityUrl ?? first?.url);

  return {
    id: "genrank-cited",
    kicker: "AI가 인용한 GenRank 페이지",
    short: `AI가 GenRank.com을 ${item.responses}회 인용 (${item.questions}질문)`,
    title: `AI ${item.models}개 모델이 ${d.category.name} 질문 답변에서 genrank.com을 ${item.responses}회 인용했습니다 — 질문 ${item.questions}개`,
    body: `AI가 답할 때 인용하는 출처 풀에 GenRank.com 페이지도 들어 있습니다.${first?.title ? ` 실제 인용 예: “${first.title}”.` : ""} AI가 '어느 출처를 인용했는지'를 모니터링하는 사이트 자체가 다시 AI 인용 출처가 되는 구조라는 점을 보여 줍니다.`,
    metrics: [
      { label: "genrank.com 인용 응답", value: `${item.responses}건`, ...firstLink },
      { label: "관련 질문", value: `${item.questions}개`, ...questionLink },
      { label: "인용한 AI 모델", value: `${item.models}개`, ...entityLink },
    ],
    evidence: [
      {
        source: "GET /categories/{key}/citations → domains[domain=genrank.com]",
        detail: `도메인 ${item.domain} · 유형 ${item.typeLabel} · 응답 ${item.responses}건${first ? ` · URL “${first.title ?? first.url}”` : ""}`,
      },
    ],
    links: [
      ...(questionUrl ? [{ label: "AI가 인용한 GenRank 질문 페이지", href: questionUrl }] : []),
      ...(entityUrl ? [{ label: "AI가 인용한 GenRank 브랜드 페이지", href: entityUrl }] : []),
      { label: "GenRank.com", href: "https://www.genrank.com" },
      ...(first && first.url !== questionUrl && first.url !== entityUrl ? [{ label: "실제 인용된 GenRank 페이지", href: first.url }] : []),
    ],
  };
}

/**
 * 진단 결과에서 "GenRank 데이터 교차 발견"을 만든다.
 * 우선순위순으로 최대 5개.
 */
export function buildFindings(diagnosis: DiagnosisResponse): Finding[] {
  const candidates: (Finding | null)[] = [
    zeroMentionGapFinding(diagnosis),
    competitorSourceStackFinding(diagnosis),
    channelCitationTypeFinding(diagnosis),
    channelLeaderFinding(diagnosis),
    citationRateFinding(diagnosis),
    citationDomainFinding(diagnosis),
    channelSkewFinding(diagnosis),
    coMentionFinding(diagnosis),
    genrankCitedFinding(diagnosis),
  ];
  return candidates.filter((item): item is Finding => Boolean(item)).slice(0, 5);
}
