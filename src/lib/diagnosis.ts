import { SAMPLE_BUNDLES } from "@/data/samples";
import CATEGORY_SNAPSHOT_RAW from "@/data/categories-snapshot.json";
import {
  CHANNEL_STATUS_META,
  CITATION_TYPE_ORDER,
  INTENT_LABELS,
  channelMeta,
  citationTypeColor,
  citationTypeLabel,
  clamp,
  fmtDateKo,
  fmtInt,
  fmtPct,
  fmtScore,
  hostOf,
  type ChannelStatus,
} from "./labels";
import { GENRANK_API_DOC, GENRANK_HOME, TTL, genrankGet } from "./genrank";
import { buildChannelCitationMix, buildCompetitorView } from "./competitor";
import type {
  ApiCategoriesResponse,
  ApiCategory,
  ApiCitationsResponse,
  ApiEntityOverview,
  ApiEntitySearchItem,
  ApiEntitySearchResponse,
  ApiGraphResponse,
  ApiMatrixResponse,
  ApiMatrixRow,
  ApiQuestionsResponse,
  ApiRankingsResponse,
  ChannelDiagnosis,
  CitationDomainView,
  CitationTypeShare,
  CitationUrlView,
  CitationsView,
  CompetitorEdgeView,
  DiagnosisResponse,
  GraphView,
  PrescriptionAction,
  PrescriptionTemplate,
  RankingRow,
  QuestionDigest,
  SlotSummary,
} from "./types";

export const SOURCE = {
  label: "GenRank.com",
  url: GENRANK_HOME,
  apiDocUrl: GENRANK_API_DOC,
  note: "순위·인용·동시 언급 데이터: GenRank.com 공개 API v2 (한국어 인덱스)",
};

type RawBundle = {
  rankings: ApiRankingsResponse;
  matrix: ApiMatrixResponse;
  citations: ApiCitationsResponse;
  graph: ApiGraphResponse;
  questions: ApiQuestionsResponse | null;
  topOverview?: ApiEntityOverview | null;
  runnerUpOverview?: ApiEntityOverview | null;
  questionDigests?: QuestionDigest[] | null;
};

type BundleResult = {
  raw: RawBundle;
  snapshot: boolean;
  capturedAt: string | null;
};

const CATEGORY_KEY_RE = /^[a-z0-9][a-z0-9-]{1,80}$/;

export function isValidCategoryKey(key: string): boolean {
  return CATEGORY_KEY_RE.test(key);
}

function normName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\s()[\]{}·・._\-/,&+]/g, "");
}

function isAcceptedEntity(entity: ApiEntitySearchItem, brand: string): boolean {
  const kind = entity.match?.kind ?? "";
  if (kind === "exact" || kind === "alias") return true;
  const target = normName(brand);
  if (!target) return false;
  if (normName(entity.name) === target) return true;
  return (entity.aliases ?? []).some((alias) => normName(alias) === target);
}

async function fetchCategoryBundle(categoryKey: string): Promise<BundleResult> {
  const sample = SAMPLE_BUNDLES[categoryKey];
  if (sample) {
    return {
      raw: {
        rankings: sample.rankings,
        matrix: sample.matrix,
        citations: sample.citations,
        graph: sample.graph,
        questions: sample.questions,
        topOverview: sample.topBrandOverview ?? null,
        runnerUpOverview: sample.runnerUpOverview ?? null,
        questionDigests: sample.questionDigests ?? null,
      },
      snapshot: true,
      capturedAt: sample.capturedAt,
    };
  }

  const key = encodeURIComponent(categoryKey);
  const [rankings, matrix, citations, graph, questions] = await Promise.all([
    genrankGet<ApiRankingsResponse>(`/categories/${key}/rankings`, { limit: 20 }, { ttlMs: TTL.categoryData }),
    genrankGet<ApiMatrixResponse>(`/categories/${key}/matrix`, { limit: 10 }, { ttlMs: TTL.categoryData }),
    genrankGet<ApiCitationsResponse>(`/categories/${key}/citations`, { limit: 20, urls: 3 }, { ttlMs: TTL.categoryData }),
    genrankGet<ApiGraphResponse>(`/categories/${key}/graph`, { nodes: 50, domains: 10, min_answers: 2 }, { ttlMs: TTL.categoryData }),
    genrankGet<ApiQuestionsResponse>(`/categories/${key}/questions`, { limit: 12 }, { ttlMs: TTL.questions }).catch(() => null),
  ]);

  // 1위·2위 브랜드 엔티티 개요: 경쟁사 인용 역설계·빈 질문 발굴에 쓴다. 실패해도 진단은 계속한다.
  const topSlug = rankings.rankings?.[0]?.slug;
  const secondSlug = rankings.rankings?.[1]?.slug;
  const overview = async (slug: string | undefined): Promise<ApiEntityOverview | null> => {
    if (!slug) return null;
    try {
      return await genrankGet<ApiEntityOverview>(`/entities/${encodeURIComponent(slug)}/overview`, {}, { ttlMs: TTL.categoryData });
    } catch {
      return null;
    }
  };
  const topOverview = await overview(topSlug);
  const runnerUpOverview = secondSlug ? await overview(secondSlug) : null;

  return {
    raw: { rankings, matrix, citations, graph, questions, topOverview, runnerUpOverview },
    snapshot: false,
    capturedAt: null,
  };
}

export async function getSampleOrLiveBundleMeta(categoryKey: string) {
  const sample = SAMPLE_BUNDLES[categoryKey];
  if (!sample) return null;
  return { capturedAt: sample.capturedAt, sampleBrand: sample.sampleBrand, categoryName: sample.categoryName };
}

/* ───────────────────────────── Diagnosis pipeline ───────────────────────────── */

export async function runDiagnosis(categoryKey: string, brandInputRaw: string): Promise<DiagnosisResponse> {
  const brandInput = brandInputRaw.trim().replace(/\s+/g, " ").slice(0, 60);
  const bundle = await fetchCategoryBundle(categoryKey);
  const { rankings, citations, graph } = bundle.raw;
  let matrix = bundle.raw.matrix;

  const categoryRef = rankings.category;

  /* 1) 브랜드 → GenRank 엔티티 매칭 */
  const sample = SAMPLE_BUNDLES[categoryKey];
  let entitiesRaw: ApiEntitySearchResponse | null = null;
  let searchFailed = false;
  let usedSnapshotBrand = false;
  if (sample && normName(sample.sampleBrand) === normName(brandInput)) {
    entitiesRaw = sample.sampleBrandEntitySearch;
    usedSnapshotBrand = true;
  } else if (brandInput.length >= 2) {
    try {
      entitiesRaw = await genrankGet<ApiEntitySearchResponse>(
        "/entities/search",
        { q: brandInput, limit: 10 },
        { ttlMs: TTL.entitySearch },
      );
    } catch {
      searchFailed = true;
    }
  }

  const entities = entitiesRaw?.entities ?? [];
  const accepted = entities.filter((entity) => isAcceptedEntity(entity, brandInput));
  const inCategory = accepted.filter((entity) => (entity.categories ?? []).some((c) => c.key === categoryKey));
  let matched: ApiEntitySearchItem | null = inCategory[0] ?? null;
  let matchedInCategory = Boolean(matched);
  if (!matched) {
    const globalExact = accepted.find((entity) => normName(entity.name) === normName(brandInput) || entity.match?.kind === "exact");
    if (globalExact) {
      matched = globalExact;
      matchedInCategory = false;
    }
  }
  const similar =
    !matched && !searchFailed
      ? entities
          .filter((entity) => (entity.categories ?? []).some((c) => c.key === categoryKey))
          .slice(0, 3)
          .map((entity) => entity.name)
      : [];

  const brandName = matched ? matched.name : brandInput;

  /* 2) 매트릭스: 내 브랜드 행 확보(pin) 또는 0건 합성 */
  let rows = matrix.rows;
  let myRawRow: ApiMatrixRow | null = null;
  let inTop10 = false;

  if (matched) {
    const existing = rows.find((row) => row.id === matched!.id || row.slug === matched!.slug);
    if (existing) {
      myRawRow = existing;
      inTop10 = !existing.pinned && rows.filter((r) => r.rank !== null && (r.rank ?? 99) <= 10).some((r) => r.id === existing.id);
    } else {
      try {
        const pinned = await genrankGet<ApiMatrixResponse>(
          `/categories/${encodeURIComponent(categoryKey)}/matrix`,
          { limit: 10, pin: matched.id },
          { ttlMs: TTL.categoryData },
        );
        matrix = pinned;
        rows = pinned.rows;
        myRawRow = pinned.rows.find((row) => row.id === matched!.id) ?? null;
        inTop10 = false;
      } catch {
        myRawRow = null;
        inTop10 = false;
      }
    }
  }

  const surfaces = matrix.surfaces;
  const leaderRowRaw = rows.find((row) => row.rank === 1) ?? rows[0] ?? null;

  const matrixRows: SlotSummary[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    rank: row.rank ?? null,
    pinned: Boolean(row.pinned),
    synthetic: false,
    cells: row.cells.map((cell) => ({ model_id: cell.model_id, trials: cell.trials, mentions: cell.mentions })),
    total: { trials: row.total?.trials ?? 0, mentions: row.total?.mentions ?? 0 },
    isMe: Boolean(matched && (row.id === matched.id || row.slug === matched.slug)),
  }));

  let myRowSummary: SlotSummary;
  if (myRawRow) {
    myRowSummary =
      matrixRows.find((row) => row.isMe) ?? {
        id: myRawRow.id,
        slug: myRawRow.slug,
        name: myRawRow.name,
        rank: myRawRow.rank ?? null,
        pinned: Boolean(myRawRow.pinned),
        synthetic: false,
        cells: myRawRow.cells.map((cell) => ({ model_id: cell.model_id, trials: cell.trials, mentions: cell.mentions })),
        total: { trials: myRawRow.total?.trials ?? 0, mentions: myRawRow.total?.mentions ?? 0 },
        isMe: true,
      };
  } else {
    const cells = surfaces.map((surface) => {
      const leaderCell = leaderRowRaw?.cells.find((cell) => cell.model_id === surface.model_id);
      return { model_id: surface.model_id, trials: leaderCell?.trials ?? 0, mentions: 0 };
    });
    myRowSummary = {
      id: null,
      slug: null,
      name: brandName,
      rank: null,
      pinned: false,
      synthetic: true,
      cells,
      total: {
        trials: cells.reduce((sum, cell) => sum + cell.trials, 0),
        mentions: 0,
      },
      isMe: true,
    };
    matrixRows.push(myRowSummary);
  }

  /* 3) 6개 AI 채널 진단 */
  const weightPctOf = (weight: number): number => (weight > 1 ? Math.round(weight) : Math.round(weight * 100));
  const weights = surfaces.map((surface) => weightPctOf(surface.weight));
  const maxWeight = Math.max(1, ...weights);

  const rawChannels = surfaces.map((surface, index) => {
    const meta = channelMeta(surface.model_id, surface.name);
    const weightPct = weights[index] ?? 0;
    const leaderCell = leaderRowRaw?.cells.find((cell) => cell.model_id === surface.model_id);
    const myCell = myRowSummary.cells.find((cell) => cell.model_id === surface.model_id);
    const trials = Math.max(leaderCell?.trials ?? 0, myCell?.trials ?? 0);
    const leaderMentions = leaderCell?.mentions ?? 0;
    const myMentions = myCell?.mentions ?? 0;
    const leaderRate = trials > 0 ? leaderMentions / trials : 0;
    const myRate = trials > 0 ? myMentions / trials : 0;
    const relative = leaderRate > 0 ? myRate / leaderRate : myRate > 0 ? 2 : 0;
    const gapPp = (leaderRate - myRate) * 100;
    const opportunityScore = clamp(Math.round(((1 - leaderRate) * weightPct * 100) / maxWeight), 0, 100);
    return {
      meta,
      weightPct,
      trials,
      leaderMentions,
      myMentions,
      leaderRate,
      myRate,
      relative,
      gapPp,
      opportunityScore,
      model_id: surface.model_id,
    };
  });

  const leaderRateSorted = [...rawChannels].sort((a, b) => a.leaderRate - b.leaderRate);
  const leaderRateRank = new Map<string, number>();
  leaderRateSorted.forEach((channel, index) => leaderRateRank.set(channel.model_id, index + 1));

  const channels: ChannelDiagnosis[] = rawChannels.map((channel) => {
    const status: ChannelStatus =
      channel.myRate === 0 ? "blind" : channel.relative < 0.5 ? "weak" : channel.relative < 1 ? "contested" : "strong";
    const insight =
      status === "blind"
        ? channel.leaderRate === 0
          ? "1위조차 언급 0회 — 아무도 없는 채널"
          : "내 브랜드 언급 0건 — 사각지대"
        : status === "weak"
          ? `1위 대비 ${Math.round(channel.relative * 100)}% — 열세`
          : status === "contested"
            ? `1위 대비 ${Math.round(channel.relative * 100)}% — 추격 구간`
            : `1위 대비 ${Math.round(channel.relative * 100)}% — 강세`;
    return {
      model_id: channel.model_id,
      key: channel.meta.key,
      short: channel.meta.short,
      detail: channel.meta.detail,
      color: channel.meta.color,
      badgeClass: channel.meta.badgeClass,
      weightPct: channel.weightPct,
      trials: channel.trials,
      leaderMentions: channel.leaderMentions,
      myMentions: channel.myMentions,
      leaderRate: channel.leaderRate,
      myRate: channel.myRate,
      relative: channel.relative,
      gapPp: channel.gapPp,
      leaderRateAscRank: leaderRateRank.get(channel.model_id) ?? 0,
      opportunityScore: channel.opportunityScore,
      status,
      isBlank: false,
      recommendationKind: "blind",
      insight,
    };
  });

  const blindPool = channels.filter((channel) => channel.myRate === 0);
  let blankChannel: ChannelDiagnosis | null = null;
  if (blindPool.length > 0) {
    blankChannel =
      [...blindPool].sort(
        (a, b) => b.opportunityScore - a.opportunityScore || b.weightPct - a.weightPct || a.leaderRate - b.leaderRate,
      )[0] ?? null;
  } else {
    // 모든 채널에 언급이 있으면: 가중치 × 1위 격차가 가장 큰 채널 → 없으면 방어 채널
    const gapCandidates = channels
      .map((channel) => ({ channel, gapScore: channel.weightPct * Math.max(channel.leaderRate - channel.myRate, 0) }))
      .filter((entry) => entry.gapScore > 0)
      .sort((a, b) => b.gapScore - a.gapScore || b.channel.weightPct - a.channel.weightPct);
    if (gapCandidates.length > 0) {
      blankChannel = gapCandidates[0].channel;
      blankChannel.recommendationKind = "gap";
    } else {
      blankChannel =
        [...channels].sort(
          (a, b) => b.opportunityScore - a.opportunityScore || b.weightPct - a.weightPct || a.gapPp - b.gapPp,
        )[0] ?? null;
      if (blankChannel) blankChannel.recommendationKind = "defend";
    }
  }
  if (blankChannel) blankChannel.isBlank = true;

  /* 4) 순위·점수 격차 */
  const leaderRaw = rankings.rankings.find((row) => row.rank === 1) ?? rankings.rankings[0] ?? null;
  const leaderScore = leaderRaw?.score ?? 0;
  const rankingRows: RankingRow[] = rankings.rankings.slice(0, 20).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    rank: row.rank,
    score: row.score,
    previousRank: row.previous_rank ?? null,
    scoreGap: leaderScore - row.score,
    relativeScore: leaderScore > 0 ? row.score / leaderScore : 0,
    isLeader: row.rank === 1,
    isMe: Boolean(matched && row.id === matched.id),
  }));
  const myRankingRow = matched ? rankingRows.find((row) => row.id === matched!.id) : undefined;
  const myRank = myRankingRow?.rank ?? myRawRow?.rank ?? null;
  const myScore = myRankingRow?.score ?? null;

  /* 5) 인용 출처 X-Ray */
  const citationAnswers = (citations.answers ?? []).map((answer) => {
    const meta = channelMeta(answer.model_id);
    return {
      model_id: answer.model_id,
      short: meta.short,
      asked: answer.asked ?? 0,
      answers: answer.answers ?? 0,
      citedAnswers: answer.cited_answers ?? 0,
    };
  });
  const totalAsked = citationAnswers.reduce((sum, answer) => sum + answer.asked, 0);
  const totalAnswers = citationAnswers.reduce((sum, answer) => sum + answer.answers, 0);
  const totalCitedAnswers = citationAnswers.reduce((sum, answer) => sum + answer.citedAnswers, 0);

  const typeMap = new Map<string, CitationTypeShare>();
  for (const type of CITATION_TYPE_ORDER) {
    typeMap.set(type, {
      type,
      label: citationTypeLabel(type),
      color: citationTypeColor(type),
      responses: 0,
      share: 0,
      byModel: [],
    });
  }
  for (const type of citations.types ?? []) {
    const byModel = (type.by_model ?? []).map((entry) => ({
      model_id: entry.model_id,
      short: channelMeta(entry.model_id).short,
      responses: entry.responses ?? 0,
    }));
    const responses = byModel.reduce((sum, entry) => sum + entry.responses, 0);
    typeMap.set(type.type, {
      type: type.type,
      label: citationTypeLabel(type.type),
      color: citationTypeColor(type.type),
      responses,
      share: 0,
      byModel,
    });
  }
  const types: CitationTypeShare[] = [...typeMap.values()];
  const totalTypeResponses = types.reduce((sum, type) => sum + type.responses, 0);
  for (const type of types) {
    type.share = totalTypeResponses > 0 ? type.responses / totalTypeResponses : 0;
  }
  types.sort((a, b) => b.responses - a.responses);

  const domains: CitationDomainView[] = (citations.domains ?? []).map((domain) => ({
    domain: domain.domain,
    type: domain.type,
    typeLabel: citationTypeLabel(domain.type),
    color: citationTypeColor(domain.type),
    responses: domain.responses ?? 0,
    questions: domain.questions ?? 0,
    models: domain.models ?? 0,
    share: totalTypeResponses > 0 ? (domain.responses ?? 0) / totalTypeResponses : 0,
    urls: (domain.urls ?? []).map((url) => ({
      url: url.url,
      title: url.title && url.title.trim().length > 0 ? url.title : hostOf(url.url),
      responses: url.responses ?? 0,
    })),
  }));

  const topUrls: CitationUrlView[] = domains
    .flatMap((domain) =>
      domain.urls.map((url) => ({
        url: url.url,
        title: url.title,
        responses: url.responses,
        domain: domain.domain,
        typeLabel: domain.typeLabel,
      })),
    )
    .sort((a, b) => b.responses - a.responses)
    .slice(0, 8);

  const citationsView: CitationsView = {
    weekStart: citations.week_start ?? null,
    answers: citationAnswers,
    totals: {
      asked: totalAsked,
      answers: totalAnswers,
      citedAnswers: totalCitedAnswers,
      responses: totalTypeResponses,
    },
    types,
    domains,
    topUrls,
  };

  /* 6) 동시 언급 그래프 */
  const nodeById = new Map((graph.nodes ?? []).map((node) => [node.id, node]));
  const edges: CompetitorEdgeView[] = (graph.edges ?? [])
    .map((edge) => ({
      a: nodeById.get(edge.a)?.name ?? edge.a,
      b: nodeById.get(edge.b)?.name ?? edge.b,
      answers: edge.answers ?? 0,
      questions: edge.questions ?? 0,
      surfaces: edge.surfaces ?? 0,
    }))
    .sort((a, b) => b.answers - a.answers)
    .slice(0, 8);

  const competitors = [...(graph.nodes ?? [])]
    .sort((a, b) => (b.answers ?? 0) - (a.answers ?? 0))
    .slice(0, 8)
    .map((node) => ({ name: node.name, rank: node.rank ?? null, answers: node.answers ?? 0 }));

  const sourceDomainMap = new Map((graph.sources?.domains ?? []).map((domain) => [domain.domain, domain]));
  const sourceEntityMap = new Map((graph.sources?.entities ?? []).map((entity) => [entity.id, entity]));
  const domainFlow = (graph.sources?.links ?? [])
    .map((link) => {
      const domain = sourceDomainMap.get(link.domain);
      const entity = sourceEntityMap.get(link.entity_id);
      const node = nodeById.get(link.entity_id);
      const type = domain?.type ?? "other";
      return {
        domain: link.domain,
        type,
        typeLabel: citationTypeLabel(type),
        color: citationTypeColor(type),
        entityName: entity?.name ?? node?.name ?? link.entity_id,
        entityRank: entity?.rank ?? node?.rank ?? null,
        answers: link.answers ?? 0,
      };
    })
    .sort((a, b) => b.answers - a.answers)
    .slice(0, 12);

  const graphView: GraphView = {
    window: graph.window
      ? { from_week: graph.window.from_week, to_week: graph.window.to_week, weeks: graph.window.weeks }
      : null,
    competitors,
    edges,
    domainFlow,
    sourceDomains: [...(graph.sources?.domains ?? [])]
      .sort((a, b) => (b.answers ?? 0) - (a.answers ?? 0))
      .slice(0, 10)
      .map((domain) => ({
        domain: domain.domain,
        typeLabel: citationTypeLabel(domain.type),
        color: citationTypeColor(domain.type),
        answers: domain.answers ?? 0,
      })),
  };

  /* 7) 질문 (초안 질문 커버리지 채점에 최대 12개 사용) */
  const questions = (bundle.raw.questions?.questions ?? [])
    .filter((question) => question.status !== "retired")
    .slice(0, 12)
    .map((question) => {
      const intent = question.intent ?? inferIntent(question.text);
      return {
        slug: question.slug,
        text: question.text,
        intent,
        intentLabel: INTENT_LABELS[intent] ?? "일반 질문",
        topic: question.topic ?? "",
      };
    });

  /* 8) 브랜드 안내 문구 */
  const brandNote = buildBrandNote({
    brandInput,
    brandName,
    matched,
    matchedInCategory,
    myRank,
    searchFailed,
    usedSnapshotBrand,
    similar,
  });

  const weekStart = rankings.week_start ?? bundle.raw.matrix.meta.week_start ?? "";
  const methodologyVersion = rankings.methodology_version ?? bundle.raw.matrix.meta.methodology_version ?? "";

  /* 7-b) 경쟁사 인용 역설계 (v7) — 엔티티 개요 × 주 채널 × 업종 질문 목록 */
  const rawQuestionList = (bundle.raw.questions?.questions ?? []).map((q) => ({ slug: q.slug, text: q.text, status: q.status }));
  const competitor = buildCompetitorView(bundle.raw.topOverview, rankings.rankings?.[0], channels, rawQuestionList);
  const runnerUp = buildCompetitorView(bundle.raw.runnerUpOverview, rankings.rankings?.[1], channels, rawQuestionList);
  const channelCitationMix = buildChannelCitationMix(channels, citationsView);
  // 정적 프리렌더에서도 같은 값이 나오도록 현재 시각 대신 응답의 generated_at·스냅샷 캡처 시각을 쓴다.
  const generatedAt =
    rankings.meta?.generated_at ?? citations.meta?.generated_at ?? bundle.capturedAt ?? `${weekStart}T00:00:00.000Z`;

  /* 9) 처방전 */
  const { actions, templates } = buildActionPlan({
    categoryName: categoryRef.name_ko,
    brandName,
    leaderName: leaderRaw?.name ?? "1위 브랜드",
    leaderSlug: leaderRaw?.slug ?? "",
    myRank,
    blankChannel,
    citations: citationsView,
    graph: graphView,
    questions,
    weekStart,
  });

  const reportText = buildReportText({
    categoryName: categoryRef.name_ko,
    categoryKey,
    categoryUrl: `${GENRANK_HOME}/ko-kr/c/${encodeURIComponent(categoryKey)}`,
    brandName,
    brandNote,
    myRank,
    myScore,
    leaderName: leaderRaw?.name ?? null,
    leaderScore: leaderRaw?.score ?? null,
    weekStart,
    methodologyVersion,
    rankingRows,
    channels,
    blankChannel,
    citations: citationsView,
    graph: graphView,
    actions,
    templates,
    snapshot: bundle.snapshot,
    capturedAt: bundle.capturedAt,
  });

  return {
    ok: true,
    category: {
      key: categoryRef.key,
      name: categoryRef.name_ko,
      nameEn: categoryRef.name_en,
      level: categoryRef.level,
      url: `${GENRANK_HOME}/ko-kr/c/${encodeURIComponent(categoryKey)}`,
    },
    brand: {
      input: brandInput,
      name: brandName,
      matched: Boolean(matched),
      matchedInCategory,
      entityId: matched?.id ?? null,
      slug: matched?.slug ?? null,
      rank: myRank,
      score: myScore,
      inTop10,
      pinned: Boolean(myRawRow?.pinned),
      note: brandNote,
      url: matched ? `${GENRANK_HOME}/ko-kr/e/${encodeURIComponent(matched.slug)}` : null,
      similar,
    },
    meta: {
      weekStart,
      previousWeek: rankings.previous_week ?? "",
      methodologyVersion,
      generatedAt,
      snapshot: bundle.snapshot,
      capturedAt: bundle.capturedAt,
    },
    rankings: {
      total: rankings.total ?? rankingRows.length,
      leader: leaderRaw
        ? { id: leaderRaw.id, slug: leaderRaw.slug, name: leaderRaw.name, score: leaderRaw.score }
        : null,
      rows: rankingRows,
      myRank,
      myScore,
    },
    channels,
    blankChannel,
    matrix: {
      window: { from_week: matrix.window?.from_week ?? "", to_week: matrix.window?.to_week ?? "" },
      surfaces: surfaces.map((surface, index) => {
        const meta = channelMeta(surface.model_id, surface.name);
        return {
          model_id: surface.model_id,
          short: meta.short,
          detail: meta.detail,
          color: meta.color,
          weightPct: weights[index] ?? 0,
        };
      }),
      rows: matrixRows,
    },
    citations: citationsView,
    graph: graphView,
    questions,
    competitor,
    runnerUp,
    questionDigests: bundle.raw.questionDigests ?? [],
    channelCitationMix,
    plan: { actions, templates },
    reportText,
    source: SOURCE,
  };
}

/* ───────────────────────────── Notes & plan builders ───────────────────────────── */

function inferIntent(text: string): string {
  if (/(추천|순위|좋은|잘하는|맛있|유명|베스트|top)/i.test(text)) return "best";
  if (/(vs|비교|차이|다른)/i.test(text)) return "compare";
  if (/(예약|가격|비용|어떻게|어디서|가능)/i.test(text)) return "transactional";
  return "choose";
}

function buildBrandNote(input: {
  brandInput: string;
  brandName: string;
  matched: ApiEntitySearchItem | null;
  matchedInCategory: boolean;
  myRank: number | null;
  searchFailed: boolean;
  usedSnapshotBrand: boolean;
  similar: string[];
}): string {
  const { brandInput, brandName, matched, matchedInCategory, myRank, searchFailed, usedSnapshotBrand, similar } = input;
  if (matched) {
    if (matchedInCategory) {
      if (myRank !== null) {
        return `GenRank 인덱스의 '${matched.name}' 브랜드로 자동 매칭되었습니다. 이 업종 현재 ${myRank}위입니다.`;
      }
      return `GenRank 인덱스의 '${matched.name}' 브랜드로 매칭되었습니다. 이 업종 순위에는 아직 진입하지 못했습니다(최근 4주 순위 없음).`;
    }
    return `GenRank 인덱스에 '${matched.name}'(으)로 등록되어 있지만, 이 업종 카테고리에서는 측정되지 않았습니다. 이 업종 기준 미순위 브랜드로 진단했습니다.`;
  }
  if (brandInput.length < 2) {
    return "브랜드명이 1자여서 자동 매칭을 건너뛰고, 신규·미순위 브랜드로 가정해 진단했습니다.";
  }
  if (searchFailed) {
    return "브랜드 자동 매칭을 불러오지 못해 신규·미순위 브랜드로 가정해 진단했습니다.";
  }
  if (usedSnapshotBrand) {
    return `'${brandName}'은(는) GenRank 인덱스에서 찾을 수 없는 신규·미순위 브랜드입니다. 6개 AI 어디에서도 아직 언급되지 않은 상태로 가정했습니다.`;
  }
  if (similar.length > 0) {
    return `'${brandName}'과(와) 정확히 일치하는 브랜드를 찾지 못해 신규·미순위 브랜드로 진단했습니다. 이름이 비슷한 인덱스 브랜드: ${similar.join(", ")}`;
  }
  return `'${brandName}'은(는) GenRank 인덱스에서 찾을 수 없습니다. 아직 AI 답변에 등장하지 않는 신규·미순위 브랜드로 가정해 진단했습니다.`;
}

function buildActionPlan(input: {
  categoryName: string;
  brandName: string;
  leaderName: string;
  leaderSlug: string;
  myRank: number | null;
  blankChannel: ChannelDiagnosis | null;
  citations: CitationsView;
  graph: GraphView;
  questions: { slug: string; text: string; intent: string; intentLabel: string; topic: string }[];
  weekStart: string;
}): { actions: PrescriptionAction[]; templates: PrescriptionTemplate[] } {
  const { categoryName, brandName, leaderName, blankChannel, citations, graph, questions, weekStart } = input;

  const topType = citations.types.find((type) => type.responses > 0) ?? citations.types[0] ?? null;
  const topDomains = citations.domains.slice(0, 3);
  const topDomain = topDomains[0] ?? null;
  const topUrl = citations.topUrls[0] ?? null;
  const topEdge = graph.edges[0] ?? null;
  const topFlow = graph.domainFlow[0] ?? null;
  const topCompetitors = graph.competitors.slice(0, 4);

  const questionHints = questions.slice(0, 3).map((question) => `"${question.text}"`);
  const intentExample =
    questions[0]?.intentLabel ??
    (topType ? `${topType.label} 콘텐츠` : "추천·비교형 콘텐츠");

  const topChannelLabel = topDomain?.typeLabel ?? topType?.label ?? "인용 채널";

  /* ── Action 1: 빈틈 AI 채널 ── */
  const actions: PrescriptionAction[] = [];
  if (blankChannel) {
    const recKind = blankChannel.recommendationKind;
    const leaderPct = fmtPct(blankChannel.leaderRate);
    const myPct = fmtPct(blankChannel.myRate);
    const gapPctText = `${Math.abs(blankChannel.gapPp).toFixed(0)}%p`;
    const citationHint = topDomain
      ? `AI 답변이 가장 많이 인용하는 ${topDomain.typeLabel} 채널(${topDomain.domain} 등)에 같은 문장을 올리고, 실제 인용된 페이지 형식(질문형 제목 + 비교표 + 가격·위치)을 따라 하세요.`
      : `AI가 인용하기 쉬운 형태(질문형 제목 + 3줄 요약 + 표)로 정리해 올리세요.`;

    if (recKind === "gap") {
      const midTarget = Math.min(1, blankChannel.myRate + (blankChannel.leaderRate - blankChannel.myRate) * 0.5);
      actions.push({
        priority: 1,
        tag: "격차 채널 공략",
        title: `${blankChannel.short}부터 공략 — 1위 ${leaderName}와(과) 격차가 가장 큰 채널`,
        summary: `${blankChannel.short}(가중치 ${blankChannel.weightPct}%)에서 1위 ${leaderName}의 점유율은 ${leaderPct}, ${brandName}은 ${myPct}입니다. 격차 ${gapPctText} — 가중치를 곱하면 6개 채널 중 가장 큽니다.`,
        why: `GenRank 4주 매트릭스 기준 ${blankChannel.short}에서 1위 ${leaderName}은 ${blankChannel.leaderMentions}/${blankChannel.trials}회, ${brandName}은 ${blankChannel.myMentions}/${blankChannel.trials}회 언급됐습니다. 가중치 ${blankChannel.weightPct}% 대비 격차가 ${gapPctText}로 가장 커서, 여기서 점유율을 올리면 종합 순위가 가장 빨리 움직입니다.`,
        steps: [
          `${blankChannel.short}에서 이 업종 질문 유형(${intentExample})을 겨냥해, 1위 ${leaderName}이(가) 아직 답하지 못한 [비교 기준·가격·후기] 정보를 ${brandName}의 사실 기반으로 정리해 오늘 1건 발행하세요.`,
          citationHint,
          `네이버 플레이스·공식 홈페이지·블로그의 상호·주소·영업시간·가격 정보를 동일하게 맞춰 AI가 사실을 교차 확인할 수 있게 하세요.`,
          `7일 뒤 같은 조건으로 재진단해 ${blankChannel.short} 내 ${brandName} 점유율이 ${myPct}에서 올라갔는지 확인하세요.`,
        ],
        kpi: `${blankChannel.short} 내 ${brandName} 점유율 ${myPct} → 4주 내 ${fmtPct(midTarget)} 이상 (1위 격차 절반 줄이기)`,
        evidence: [
          { label: "가중치", value: `${blankChannel.weightPct}%` },
          { label: "1위 점유율", value: leaderPct },
          { label: "내 점유율", value: myPct },
          { label: "1위 격차", value: gapPctText },
        ],
      });
    } else if (recKind === "defend") {
      actions.push({
        priority: 1,
        tag: "방어 채널 최신화",
        title: `${blankChannel.short} 1위 방어 — 이미 앞서 있는 채널의 공식 정보 최신화`,
        summary: `${blankChannel.short}(가중치 ${blankChannel.weightPct}%)에서 ${brandName} ${myPct}로 1위 ${leaderName}(${leaderPct})보다 앞서 있습니다. 여유가 가장 적은 방어선입니다.`,
        why: `GenRank 4주 매트릭스 기준 ${blankChannel.short}에서 ${brandName}은 ${blankChannel.myMentions}/${blankChannel.trials}회, 1위 ${leaderName}은 ${blankChannel.leaderMentions}/${blankChannel.trials}회 언급됐습니다. 이미 앞서 있지만 가중치 ${blankChannel.weightPct}% 채널이라 정보가 낡으면 역전될 수 있습니다.`,
        steps: [
          `${brandName}이(가) 1위로 언급되는 ${blankChannel.short}에서 [가격·영업시간·대표 메뉴/시술]이 최신인지 오늘 바로 점검하고 공식 페이지를 업데이트하세요.`,
          `최근 후기·소식·성과를 ${blankChannel.short}가 참고하기 쉬운 ${topChannelLabel} 채널(${topDomain?.domain ?? "공식 채널"})에 1건 추가 발행하세요.`,
          `네이버 플레이스·공식 홈페이지·블로그의 상호·주소·영업시간·가격 정보를 동일하게 유지해 AI가 사실을 교차 확인할 수 있게 하세요.`,
          `7일 뒤 같은 조건으로 재진단해 ${blankChannel.short} 내 ${brandName} 점유율이 ${myPct} 이상 유지되는지 확인하세요.`,
        ],
        kpi: `${blankChannel.short} 내 ${brandName} 점유율 ${myPct} 유지 → 4주 내 격차 확대`,
        evidence: [
          { label: "가중치", value: `${blankChannel.weightPct}%` },
          { label: "내 점유율", value: myPct },
          { label: "1위 점유율", value: leaderPct },
          { label: "리드 격차", value: gapPctText },
        ],
      });
    } else {
      const leaderLowRankText =
        blankChannel.leaderRate === 0
          ? `1위 ${leaderName}조차 이 채널에서는 한 번도 언급되지 않았습니다`
          : `1위 점유율은 6개 채널 중 ${blankChannel.leaderRateAscRank}번째로 낮은 ${leaderPct}입니다`;
      actions.push({
        priority: 1,
        tag: "빈틈 AI 채널 선점",
        title: `${blankChannel.short}부터 공략 — ${leaderName}의 방어가 가장 얇은 채널`,
        summary: `${blankChannel.short}(가중치 ${blankChannel.weightPct}%)에서 1위 ${leaderName}의 언급 점유율은 ${leaderPct}, ${brandName}은 ${myPct}입니다. 빈틈 지수 ${blankChannel.opportunityScore}/100.`,
        why: `GenRank 4주 매트릭스 기준 ${blankChannel.short}에서 ${leaderLowRankText}. ${brandName}은 이 채널에서 ${blankChannel.myMentions}회 언급(측정 ${blankChannel.trials}회)에 그칩니다. ${blankChannel.leaderRate === 0 ? "아무도 선점하지 않았으니 첫 콘텐츠가 곧 기준이 됩니다." : `1위 격차는 ${gapPctText}입니다.`}`,
        steps: [
          `${blankChannel.short}가 이 업종 질문에서 자주 마주치는 유형(${intentExample})을 그대로 살려, ${brandName}을(를) 한 문장으로 정의하는 콘텐츠를 오늘 1건 발행하세요.`,
          citationHint,
          `네이버 플레이스·공식 홈페이지·블로그의 상호·주소·영업시간·가격 정보를 동일하게 맞춰 AI가 사실을 교차 확인할 수 있게 하세요.`,
          `7일 뒤 같은 조건으로 재진단해 ${blankChannel.short} 언급 수가 ${blankChannel.myMentions}건에서 늘었는지 확인하세요.`,
        ],
        kpi: `${blankChannel.short} 내 ${brandName} 언급 ${blankChannel.myMentions}건 → 4주 내 ${Math.max(blankChannel.myMentions + 1, 1)}건 이상`,
        evidence: [
          { label: "가중치", value: `${blankChannel.weightPct}%` },
          { label: "1위 점유율", value: leaderPct },
          { label: "내 점유율", value: myPct },
          { label: "빈틈 지수", value: `${blankChannel.opportunityScore}/100` },
        ],
      });
    }
  }

  /* ── Action 2: 인용 소스 장악 ── */
  const domainSentence = topDomains.length
    ? topDomains
        .map((domain, index) => `${index + 1}) ${domain.domain}(${domain.typeLabel}, ${domain.responses}건)`)
        .join(", ")
    : "인용 도메인 데이터 없음";

  actions.push({
    priority: 2,
    tag: "AI 인용 소스 장악",
    title: `AI가 실제로 긁어가는 ${topChannelLabel} 채널에 ${brandName} 정보 심기`,
    summary:
      topType && topDomain
        ? `유형별 인용 비중 1위는 ${topType.label}(${fmtPct(topType.share)}), 개별 최다 인용 도메인은 ${topDomain.domain}(${topDomain.typeLabel}, ${topDomain.responses}건)입니다.`
        : topType
          ? `이 업종 AI 답변 인용 응답의 ${fmtPct(topType.share)}가 ${topType.label}에서 나옵니다.`
          : `아직 이 업종의 인용 데이터가 충분하지 않습니다. 인용이 쌓인 채널부터 기준을 잡으세요.`,
    why: `GenRank ${fmtDateKo(citations.weekStart ?? weekStart)} 주간 기준, ${citations.totals.answers}개 AI 답변 중 ${citations.totals.citedAnswers}개가 출처를 인용했고 총 ${fmtInt(citations.totals.responses)}건의 유형별 인용이 잡혔습니다. 인용 상위 채널: ${domainSentence}.`,
    steps: [
      topDomain
        ? `Top1 ${topDomain.domain}(${topDomain.typeLabel}) — 인용 ${topDomain.responses}건·질문 ${topDomain.questions}개·${topDomain.models}개 AI가 참고.${topDomain.urls[0] ? ` 실제 인용 페이지: "${topDomain.urls[0].title}" (${topDomain.urls[0].url})` : ""} 같은 채널·형식으로 ${brandName} 소개·후기·리스트 등재를 오늘 1건 진행하세요.`
        : `이 업종에서 AI가 인용하는 대표 채널을 1곳 골라 ${brandName}의 사실 정보를 등록하세요.`,
      topDomains[1]
        ? `Top2 ${topDomains[1].domain}(${topDomains[1].typeLabel}, ${topDomains[1].responses}건)에도 주소·가격·차별점을 같은 표현으로 등록해 AI가 교차 확인할 수 있게 하세요.`
        : `공식 홈페이지·네이버 플레이스에 주소·가격·영업시간을 같은 표현으로 통일하세요.`,
      topUrl
        ? `인용 1위 페이지 "${topUrl.title}"의 구조를 벤치마킹하세요: 질문형 제목 → 3줄 결론 → 비교표/가격표 → 자주 묻는 질문 순서.`
        : `질문형 제목 → 3줄 결론 → 비교표 → FAQ 순서로 콘텐츠를 구성하세요.`,
      `인용 상위 도메인에 아직 없는 정보(예약 방법, 가격표, 주차·이용 안내)를 표 형태로 정리하면 AI가 발췌하기 쉽습니다.`,
    ],
    kpi: topDomain
      ? `${topDomain.domain} 내 ${brandName} 언급 페이지 1건 이상 등재 → 4주 내 AI 인용 관측`
      : `${brandName} 공식 정보 페이지 정비 → 4주 내 AI 인용 관측`,
    evidence: [
      { label: "최다 인용 유형", value: topType ? `${topType.label} ${fmtPct(topType.share)}` : "–" },
      { label: "최다 인용 도메인", value: topDomain?.domain ?? "–" },
      { label: "인용 응답", value: topDomain ? `${topDomain.responses}건` : "–" },
      { label: "총 인용 응답", value: `${fmtInt(citations.totals.responses)}건` },
    ],
  });

  /* ── Action 3: 경쟁 지형 ── */
  const edgeSentence = topEdge
    ? `${topEdge.a} ↔ ${topEdge.b}가 ${topEdge.answers}개 답변에서 동시 언급됩니다.`
    : "동시 언급 데이터가 아직 충분하지 않습니다.";
  const flowSentence = topFlow
    ? `${topFlow.domain}(${topFlow.typeLabel}) → ${topFlow.entityName} 인용 흐름이 ${topFlow.answers}건으로 가장 강합니다.`
    : "";
  const competitorsLine = topCompetitors.length > 0 ? topCompetitors.map((c) => c.name).join(", ") : leaderName;

  actions.push({
    priority: 3,
    tag: "경쟁 지형 공략",
    title: `${leaderName}와(과) 함께 언급되는 라이벌 구도에 끼어들기`,
    summary: `${edgeSentence} ${flowSentence}`.trim(),
    why: `AI는 한 답변에서 여러 브랜드를 나란히 비교합니다. 동시 언급 상위권에 올라야 ${brandName}이(가) 후보군에 들 수 있습니다. GenRank 최근 4주 그래프의 상위 동시 언급 쌍 ${graph.edges.length}개와 도메인→브랜드 인용 흐름 ${graph.domainFlow.length}건을 기준으로 골랐습니다.`,
    steps: [
      topFlow
        ? `경쟁사 ${topFlow.entityName}이(가) 인용되는 ${topFlow.domain}에 ${brandName}도 같은 형식(프로필·가격·리뷰)으로 등재하고 차별점을 숫자로 적으세요.`
        : `${leaderName}이(가) 인용되는 채널에 ${brandName}의 차별점을 숫자로 정리해 등재하세요.`,
      topEdge
        ? `"${topEdge.a} vs ${topEdge.b}"처럼 AI가 비교하는 구도가 보입니다. "${leaderName} vs ${brandName}" 비교 콘텐츠(장단점 표, 가격 비교, 어떤 고객에게 맞는지)를 1건 발행하세요.`
        : `"${leaderName} vs ${brandName}" 비교 콘텐츠(장단점 표, 가격 비교)를 1건 발행하세요.`,
      `동시 언급 상위 브랜드(${competitorsLine})가 함께 등장하는 채널에 ${brandName}의 사실 정보를 보강하세요.`,
      questionHints.length > 0
        ? `실제 AI 질문 예시(${questionHints.join(", ")})를 제목·소제목에 그대로 녹여 답변형 콘텐츠로 만드세요.`
        : `리뷰·후기에서 자주 쓰는 선택 기준(가격·위치·예약 등)을 제목과 본문에 직접 명시하세요.`,
    ],
    kpi: `동시 언급 0건 → 4주 내 ${leaderName}와(와) 동시 언급 1건 이상`,
    evidence: [
      { label: "최상위 동시 언급", value: topEdge ? `${topEdge.a} ↔ ${topEdge.b} ${topEdge.answers}건` : "–" },
      { label: "최강 인용 흐름", value: topFlow ? `${topFlow.domain} → ${topFlow.entityName}` : "–" },
      { label: "흐름 인용", value: topFlow ? `${topFlow.answers}건` : "–" },
    ],
  });

  /* ── Templates ── */
  const templates: PrescriptionTemplate[] = [];
  const effectiveQuestions =
    questions.length >= 2
      ? questions.slice(0, 4)
      : [
          { slug: "d1", text: `${categoryName} 선택할 때 가장 중요한 기준은 무엇인가요?`, intent: "best", intentLabel: "추천·순위형", topic: "" },
          { slug: "d2", text: `${categoryName} 추천 순위는 어떻게 되나요?`, intent: "best", intentLabel: "추천·순위형", topic: "" },
          { slug: "d3", text: `${brandName}의 가격과 이용 방법은 어떻게 되나요?`, intent: "transactional", intentLabel: "예약·거래형", topic: "" },
          { slug: "d4", text: `${brandName}은(는) 어떤 곳인가요?`, intent: "choose", intentLabel: "선택형", topic: "" },
        ];

  const faqLines: string[] = [];
  effectiveQuestions.forEach((question, index) => {
    let body: string;
    if (question.intent === "best") {
      body = `${brandName}은(는) ${categoryName} 중에서 [핵심 강점 1: 예) 가격 경쟁력]과(와) [핵심 강점 2: 예) 예약제 운영]을(를) 갖춘 곳입니다. [지역]에서 [대표 메뉴·시술·서비스]을(를) 찾는다면 ${brandName}을(를) 먼저 비교해 보세요. ${leaderName} 같은 다른 곳과 비교할 때는 [차별 포인트]가 다릅니다.`;
    } else if (question.intent === "compare") {
      body = `가격·접근성·[선택 기준]을(를) 우선한다면 ${brandName}이(가) 유리합니다. ${leaderName}은(는) [경쟁사 강점], ${brandName}은(는) [차별점]으로 비교해 볼 수 있습니다.`;
    } else if (question.intent === "transactional") {
      body = `${brandName}은(는) [가격 또는 시작가]부터이며, 예약은 [전화번호·예약 링크]로 가능합니다. 영업시간은 [영업시간], 위치는 [주소]입니다. [주차·이용 안내]도 확인하세요.`;
    } else {
      body = `${brandName}은(는) [지역]에서 [대표 메뉴·시술·서비스]을(를) 제공하는 ${categoryName}입니다. [대상 고객]에게 추천하는 이유는 [강점 1], [강점 2]입니다. 문의: [전화번호·링크].`;
    }
    faqLines.push(`Q${index + 1}. ${question.text}\nA${index + 1}. ${body}`);
  });

  templates.push({
    id: "faq",
    title: "FAQ 초안",
    description: "GenRank 실제 질문 유형을 바탕으로 만든 FAQ입니다. [대괄호]를 실제 정보로 바꿔 공식 페이지·블로그에 올리세요.",
    text: `${faqLines.join("\n\n")}\n\n※ 출처: GenRank.com — ${fmtDateKo(weekStart)} 주간 ${categoryName} AI 질문·인용 데이터 기반 초안`,
  });

  const domainList = topDomains.length > 0 ? topDomains.map((domain) => domain.domain).join(", ") : "[AI가 인용하는 채널]";
  templates.push({
    id: "intro",
    title: "브랜드 소개글 초안",
    description: "AI가 발췌하기 좋은 사실형 문장(강점·가격·위치·이용법)으로 구성한 소개글입니다.",
    text: `${brandName} — ${categoryName} 브랜드 소개

${brandName}은(는) [지역·지점]에서 [대표 메뉴·시술·서비스]을(를) 제공하는 ${categoryName}입니다.
· 핵심 강점: [강점 1], [강점 2]
· 가격·비용: [가격표 또는 시작가]
· 위치·이용: [주소] / [영업시간] / [예약·문의 방법]
· 차별점: [경쟁사와 다른 점을 숫자로]

AI 검색이 참고하는 사실 정보
GenRank.com 집계 기준, ${fmtDateKo(weekStart)} 주간 ${categoryName} 업종 AI 답변의 인용 응답 중 ${topType ? fmtPct(topType.share) : "–"}가 ${topType?.label ?? "포털·블로그"} 채널에서 발생했습니다.${topDomain ? ` 가장 많이 인용된 도메인은 ${topDomain.domain}(${topDomain.responses}건)입니다.` : ""} ${brandName}은(는) ${domainList} 같은 채널에 위 정보를 같은 표현으로 꾸준히 올려 AI가 확인할 수 있는 출처를 늘려갑니다.

※ 출처: GenRank.com (${GENRANK_HOME}) — ${fmtDateKo(weekStart)} 주간 ${categoryName} AI 인용 데이터 기준`,
  });

  templates.push({
    id: "compare",
    title: "비교형 답변 템플릿",
    description: "‘A vs B’ 형태로 AI가 자주 비교하는 질문에 대비하는 복붙용 문답입니다.",
    text: `Q. ${leaderName}과(와) ${brandName}, 어디가 더 적합할까요?

A. [고객 유형 A]에게는 ${leaderName}, [고객 유형 B]에게는 ${brandName}이(가) 더 적합합니다.
· ${leaderName}: [장점 1], [장점 2]
· ${brandName}: [차별점 1], [차별점 2], [가격·위치]
· 선택 기준: [기준 1]을 우선하면 ${brandName}, [기준 2]를 우선하면 ${leaderName}입니다.

Q. ${brandName}은(는) 주변 다른 곳과 무엇이 다른가요?
A. ${brandName}은(는) ${topDomain ? `${topDomain.domain} 같은 채널에서 인용되는` : "AI가 참고하는"} ${categoryName} 브랜드입니다. [차별점 1], [차별점 2]가 핵심이며, [가격·위치·예약]에서 차이가 있습니다.

※ 수치와 사실은 본인 매장·브랜드 정보로 바꿔 넣으세요. 출처: GenRank.com`,
  });

  return { actions, templates };
}

function buildReportText(input: {
  categoryName: string;
  categoryKey: string;
  categoryUrl: string;
  brandName: string;
  brandNote: string;
  myRank: number | null;
  myScore: number | null;
  leaderName: string | null;
  leaderScore: number | null;
  weekStart: string;
  methodologyVersion: string;
  rankingRows: RankingRow[];
  channels: ChannelDiagnosis[];
  blankChannel: ChannelDiagnosis | null;
  citations: CitationsView;
  graph: GraphView;
  actions: PrescriptionAction[];
  templates: PrescriptionTemplate[];
  snapshot: boolean;
  capturedAt: string | null;
}): string {
  const {
    categoryName,
    brandName,
    brandNote,
    myRank,
    leaderName,
    leaderScore,
    weekStart,
    methodologyVersion,
    rankingRows,
    channels,
    blankChannel,
    citations,
    graph,
    actions,
    templates,
    snapshot,
    capturedAt,
  } = input;

  const lines: string[] = [];
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push("AI 1위 탈환 처방전 (GEO Action Plan)");
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push(`업종: ${categoryName} (${input.categoryKey})`);
  lines.push(`브랜드: ${brandName} · GenRank 순위: ${myRank !== null ? `${myRank}위` : "미순위"}`);
  lines.push(`진단 주간: ${fmtDateKo(weekStart)} · 방법론 v${methodologyVersion}`);
  lines.push(`브랜드 매칭: ${brandNote}`);
  lines.push("");

  lines.push("■ 요약");
  lines.push(`· 1위 브랜드: ${leaderName ?? "–"} (${leaderScore !== null ? `${fmtScore(leaderScore)}점` : "–"})`);
  if (blankChannel) {
    const recName =
      blankChannel.recommendationKind === "blind"
        ? "빈틈 AI 채널"
        : blankChannel.recommendationKind === "gap"
          ? "격차 최대 공략 채널"
          : "방어 채널";
    const extra =
      blankChannel.recommendationKind === "blind"
        ? `, 빈틈 지수 ${blankChannel.opportunityScore}/100`
        : blankChannel.recommendationKind === "gap"
          ? `, 1위 격차 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p`
          : `, 리드 ${Math.abs(blankChannel.gapPp).toFixed(0)}%p`;
    lines.push(
      `· 가장 먼저 공략할 ${recName}: ${blankChannel.short} (1위 점유율 ${fmtPct(blankChannel.leaderRate)}, 내 브랜드 ${fmtPct(blankChannel.myRate)}${extra})`,
    );
  }
  const topType = citations.types.find((type) => type.responses > 0) ?? null;
  const topDomain = citations.domains[0] ?? null;
  if (topType) lines.push(`· AI 최다 인용 유형: ${topType.label} ${fmtPct(topType.share)}`);
  if (topDomain) lines.push(`· AI 최다 인용 도메인: ${topDomain.domain} (${topDomain.responses}건)`);
  if (snapshot && capturedAt) lines.push(`· 데이터 스냅샷: ${fmtDateKo(capturedAt.slice(0, 10))} 캡처`);
  lines.push("");

  lines.push("① 6개 AI 사각지대 진단");
  lines.push("────────────────────────────────────────");
  for (const channel of channels) {
    lines.push(
      `· ${channel.short} (가중치 ${channel.weightPct}%): 1위 점유율 ${fmtPct(channel.leaderRate)} (${channel.leaderMentions}/${channel.trials}) · 내 브랜드 ${fmtPct(channel.myRate)} (${channel.myMentions}/${channel.trials}) · 1위 대비 ${Math.round(channel.relative * 100)}% · ${CHANNEL_STATUS_META[channel.status].label}${channel.isBlank ? (channel.recommendationKind === "blind" ? " ★빈틈 추천" : channel.recommendationKind === "gap" ? " ★최우선 공략" : " ★방어") : ""}`,
    );
  }
  lines.push("");
  lines.push("업종 순위 Top 10 (1위 대비 점수 격차)");
  for (const row of rankingRows.slice(0, 10)) {
    lines.push(
      `${row.rank}. ${row.name} — ${fmtScore(row.score)}점 (1위 대비 −${fmtScore(row.scoreGap)}${row.previousRank !== null && row.previousRank !== row.rank ? `, 전주 ${row.previousRank}위` : ""})${row.isMe ? " ◀ 내 브랜드" : ""}`,
    );
  }
  lines.push("");

  lines.push("② 실제 AI 인용 출처 X-Ray");
  lines.push("────────────────────────────────────────");
  lines.push(
    `주간 ${fmtDateKo(citations.weekStart ?? weekStart)} · AI 답변 ${citations.totals.answers}개 중 출처 인용 답변 ${citations.totals.citedAnswers}개 · 유형별 인용 응답 ${fmtInt(citations.totals.responses)}건`,
  );
  lines.push("도메인 유형별 비중:");
  for (const type of citations.types) {
    if (type.responses === 0) continue;
    lines.push(`· ${type.label}: ${fmtPct(type.share, 1)} (${type.responses}건)`);
  }
  lines.push("");
  lines.push("실제 Top 인용 도메인:");
  citations.domains.slice(0, 8).forEach((domain, index) => {
    lines.push(`${index + 1}. ${domain.domain} [${domain.typeLabel}] — 인용 ${domain.responses}건 · 질문 ${domain.questions}개 · ${domain.models}개 AI`);
    for (const url of domain.urls.slice(0, 2)) {
      lines.push(`   - ${url.title} (${url.responses}건) ${url.url}`);
    }
  });
  lines.push("");
  lines.push("실제 Top 인용 URL:");
  citations.topUrls.slice(0, 6).forEach((url, index) => {
    lines.push(`${index + 1}. ${url.title} (${url.responses}건) — ${url.url}`);
  });
  lines.push("");
  if (graph.edges.length > 0) {
    lines.push("동시 언급 경쟁사(4주):");
    lines.push(`· ${graph.edges.slice(0, 5).map((edge) => `${edge.a} ↔ ${edge.b} (${edge.answers}건)`).join(" / ")}`);
  }
  if (graph.domainFlow.length > 0) {
    lines.push("도메인 → 브랜드 인용 흐름:");
    lines.push(`· ${graph.domainFlow.slice(0, 5).map((flow) => `${flow.domain} → ${flow.entityName} (${flow.answers}건)`).join(" / ")}`);
  }
  lines.push("");

  lines.push("③ 오늘 바로 쓰는 1위 탈환 처방전");
  lines.push("────────────────────────────────────────");
  for (const action of actions) {
    lines.push(`[${action.priority}순위 · ${action.tag}] ${action.title}`);
    lines.push(`요약: ${action.summary}`);
    lines.push(`왜: ${action.why}`);
    action.steps.forEach((step, index) => lines.push(`  ${index + 1}) ${step}`));
    lines.push(`KPI: ${action.kpi}`);
    lines.push("");
  }

  lines.push("④ 복붙 템플릿");
  lines.push("────────────────────────────────────────");
  for (const template of templates) {
    lines.push(`[${template.title}] ${template.description}`);
    lines.push(template.text);
    lines.push("");
  }

  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push(`출처: GenRank.com (${GENRANK_HOME}) — GenRank 공개 API v2, 한국어 인덱스`);
  lines.push(`카테고리: ${input.categoryUrl}`);
  lines.push("Generank 공모전 개발 트랙 · 참가번호 0197");
  return lines.join("\n");
}

/* ───────────────────────────── Categories helpers ───────────────────────────── */

export async function fetchAllCategories(): Promise<{ data: ApiCategoriesResponse; source: "live" | "snapshot" }> {
  try {
    const data = await genrankGet<ApiCategoriesResponse>("/categories", { limit: 1000 }, { ttlMs: TTL.categories });
    return { data, source: "live" };
  } catch (error) {
    const fallback = CATEGORY_SNAPSHOT as unknown as ApiCategoriesResponse;
    if (fallback && Array.isArray(fallback.categories) && fallback.categories.length > 0) {
      return { data: fallback, source: "snapshot" };
    }
    throw error;
  }
}

const CATEGORY_SNAPSHOT = CATEGORY_SNAPSHOT_RAW as unknown as ApiCategoriesResponse;

function slimCategory(category: ApiCategory): {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  parent_key: string | null;
  questions: number;
  brands: number;
  leaders: { name: string; score: number }[];
  match: string | null;
} {
  return {
    key: category.key,
    name_ko: category.name_ko,
    name_en: category.name_en,
    level: category.level,
    parent_key: category.parent_key ?? null,
    questions: category.questions ?? 0,
    brands: category.brands ?? 0,
    leaders: (category.leaders ?? []).slice(0, 3).map((leader) => ({ name: leader.name, score: leader.score })),
    match: category.match?.kind ?? null,
  };
}

export function filterCategories(categories: ApiCategory[], query: string, limit = 30): ReturnType<typeof slimCategory>[] {
  const q = query.trim().toLowerCase();
  const normalized = q.replace(/\s+/g, "");
  let filtered: ApiCategory[];
  if (!q) {
    filtered = categories
      .filter((category) => category.level >= 2)
      .sort((a, b) => {
        const scoreA = (a.questions ?? 0) * 3 + (a.brands ?? 0);
        const scoreB = (b.questions ?? 0) * 3 + (b.brands ?? 0);
        return scoreB - scoreA;
      });
  } else {
    filtered = categories
      .map((category) => {
        const nameKo = category.name_ko.toLowerCase();
        const nameEn = category.name_en.toLowerCase();
        const key = category.key.toLowerCase();
        const compact = nameKo.replace(/\s+/g, "");
        let rank = 0;
        if (key === q || nameKo === q || nameEn === q) rank = 5;
        else if (nameKo.startsWith(q) || key.startsWith(q)) rank = 4;
        else if (nameKo.includes(q) || key.includes(q)) rank = 3;
        else if (nameEn.includes(q)) rank = 2;
        else if (compact.includes(normalized)) rank = 1;
        return { category, rank };
      })
      .filter((entry) => entry.rank > 0)
      .sort((a, b) => b.rank - a.rank || (b.category.questions ?? 0) - (a.category.questions ?? 0) || (b.category.brands ?? 0) - (a.category.brands ?? 0))
      .map((entry) => entry.category);
  }
  return filtered.slice(0, limit).map(slimCategory);
}

export async function listCategories(queryRaw: string): Promise<{
  ok: true;
  total: number;
  categories: ReturnType<typeof slimCategory>[];
  source: "live" | "snapshot";
  query: string;
}> {
  const q = queryRaw.trim().slice(0, 100);
  if (q.length === 1) {
    return { ok: true, total: 0, categories: [], source: "live", query: q };
  }
  const { data, source } = await fetchAllCategories();
  let results = filterCategories(data.categories, q, 30);
  let total = q ? results.length : data.total;
  if (q.length >= 2 && results.length === 0) {
    try {
      const apiSearch = await genrankGet<ApiCategoriesResponse>(
        "/categories",
        { q, limit: 30 },
        { ttlMs: 10 * 60 * 1000 },
      );
      results = apiSearch.categories.slice(0, 30).map(slimCategory);
      total = apiSearch.total ?? results.length;
    } catch {
      // 이름 검색 결과가 없으면 빈 목록으로 응답한다.
    }
  }
  return { ok: true, total, categories: results, source, query: q };
}
