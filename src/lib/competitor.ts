import { channelMeta, citationTypeColor, citationTypeLabel } from "./labels";
import { genrankEntityUrl, genrankQuestionUrl, genrankSourcesUrl } from "./links";
import type {
  ApiEntityOverview,
  ApiRankingRow,
  ChannelCitationMix,
  ChannelDiagnosis,
  CitationsView,
  CompetitorQuestionView,
  CompetitorSourceView,
  CompetitorView,
} from "./types";

/** overview 의 model_id 는 제공자 접두사가 없다(예: gpt-6-luna). 우리 채널 id(openai/gpt-6-luna)와 뒤쪽으로 맞춘다. */
function modelKey(modelId: string): string {
  return modelId.toLowerCase().split("/").pop() ?? modelId.toLowerCase();
}

/**
 * GenRank `/entities/{id}/overview` 응답을 "경쟁사 인용 역설계" 뷰로 바꾼다.
 * - 4주 질문별 포함률(내 브랜드는 0) → 1위가 비어 있는 질문(Zero-Mention Gap)을 찾는다.
 * - 브랜드를 언급한 답변에 실제로 인용된 출처 스택(sources) → 어느 도메인에 실려야 인용되는지 보여 준다.
 * - 우리 앱의 6개 주 채널 기준으로 그 질문에서 0회인 채널 수도 함께 센다.
 */
export function buildCompetitorView(
  overview: ApiEntityOverview | null | undefined,
  ranking: Pick<ApiRankingRow, "id" | "slug" | "name" | "rank" | "score" | "previous_rank"> | null | undefined,
  channels: Pick<ChannelDiagnosis, "model_id" | "short">[],
  categoryQuestions: { slug: string; text: string; status?: string }[],
): CompetitorView | null {
  if (!overview?.entity) return null;
  const entity = overview.entity;
  const rank = ranking?.rank ?? overview.categories?.find((c) => c.total !== undefined)?.rank ?? 1;
  const score = ranking?.score ?? 0;
  const prev = ranking?.previous_rank ?? null;

  const channelKeys = channels.map((c) => ({ model_id: c.model_id, short: c.short, key: modelKey(c.model_id) }));

  const questions: CompetitorQuestionView[] = (overview.questions ?? []).map((q) => {
    const modelMap = new Map((q.models ?? []).map((m) => [modelKey(m.model_id), m]));
    const perChannel = channelKeys.map((ch) => {
      const hit = modelMap.get(ch.key);
      return { model_id: ch.model_id, short: ch.short, mentions: hit?.mentions ?? 0, trials: hit?.trials ?? 0 };
    });
    const measured = perChannel.filter((c) => c.trials > 0);
    const zeroChannels = measured.filter((c) => c.mentions === 0).length;
    return {
      slug: q.slug,
      text: q.text,
      status: q.status,
      inclusionRate: typeof q.inclusion_rate_4w === "number" ? q.inclusion_rate_4w : null,
      mentions: (q.models ?? []).reduce((s, m) => s + (m.mentions ?? 0), 0),
      trials: (q.models ?? []).reduce((s, m) => s + (m.trials ?? 0), 0),
      meanRank: q.mean_rank ?? null,
      channels: perChannel,
      zeroChannels,
      inCategory: categoryQuestions.some((item) => item.slug === q.slug),
      active: q.status === "active",
      href: genrankQuestionUrl(q.slug),
    };
  });

  // 이 업종 질문 목록에 있지만 overview 상위 10개 밖인 활성 질문 = 포함률이 가장 낮은 빈 질문으로 본다.
  const seen = new Set(questions.map((q) => q.slug));
  for (const item of categoryQuestions) {
    if (seen.has(item.slug)) continue;
    if (item.status && item.status !== "active") continue;
    questions.push({
      slug: item.slug,
      text: item.text,
      status: item.status ?? "active",
      inclusionRate: null,
      mentions: 0,
      trials: 0,
      meanRank: null,
      channels: channelKeys.map((ch) => ({ model_id: ch.model_id, short: ch.short, mentions: 0, trials: 0 })),
      zeroChannels: 0,
      inCategory: true,
      active: true,
      href: genrankQuestionUrl(item.slug),
    });
  }

  const activeQs = questions.filter((q) => q.active);
  // 수치가 있는 질문은 포함률이 낮은 순으로 먼저, 상위 10개 밖(null) 질문은 뒤로 보낸다.
  const rateOf = (q: CompetitorQuestionView) => (q.inclusionRate === null ? 2 : q.inclusionRate);
  const weakQuestions = activeQs
    .filter((q) => q.inCategory && (q.inclusionRate === null || q.inclusionRate <= 0.2))
    .sort((a, b) => rateOf(a) - rateOf(b));
  const strongQuestions = activeQs
    .filter((q) => q.inCategory && q.inclusionRate !== null && q.inclusionRate >= 0.6)
    .sort((a, b) => (b.inclusionRate ?? 0) - (a.inclusionRate ?? 0));

  const sources: CompetitorSourceView[] = (overview.sources ?? []).slice(0, 10).map((s) => ({
    domain: s.domain,
    type: s.type,
    typeLabel: citationTypeLabel(s.type),
    answers: s.answers,
    questions: s.questions,
    surfaces: s.surfaces,
    href: genrankSourcesUrl,
  }));

  const summary = entity.score_summary;

  return {
    name: entity.name,
    slug: entity.slug,
    rank,
    score,
    previousRank: prev,
    entityId: entity.id ?? null,
    website: entity.website ?? null,
    citedAnswers: typeof entity.site?.cited_answers === "number" ? entity.site.cited_answers : null,
    inclusionRate4w: summary ? summary.inclusion_rate_4w : null,
    trials4w: summary ? summary.trials_4w : null,
    mentions4w: summary ? summary.mentions_4w : null,
    questionsScored: summary ? summary.questions : null,
    sources,
    questions,
    weakQuestions,
    strongQuestions,
    coMentions: (overview.co_mentions ?? []).slice(0, 6).map((c) => ({
      name: c.name,
      slug: c.slug ?? null,
      answers: c.answers,
      questions: c.questions,
      surfaces: c.surfaces,
    })),
    weekStart: overview.meta?.week_start ?? null,
    href: genrankEntityUrl(entity.slug),
  };
}

/**
 * 채널별 인용 출처 유형 구성 — citations.types[].by_model × citations.answers.
 * "같은 업종이라도 AI 채널마다 어떤 유형의 페이지를 인용하는지 다르다"는 사실을 계산한다.
 */
export function buildChannelCitationMix(channels: Pick<ChannelDiagnosis, "model_id" | "short" | "weightPct">[], citations: CitationsView): ChannelCitationMix[] {
  return channels.map((channel) => {
    const answer = citations.answers.find((a) => a.model_id === channel.model_id);
    const answers = answer?.answers ?? 0;
    const citedAnswers = answer?.citedAnswers ?? 0;
    const types = citations.types
      .map((type) => {
        const hit = type.byModel.find((m) => m.model_id === channel.model_id);
        const responses = hit?.responses ?? 0;
        return { type: type.type, label: citationTypeLabel(type.type), responses, share: 0, color: citationTypeColor(type.type) };
      })
      .filter((t) => t.responses > 0)
      .sort((a, b) => b.responses - a.responses);
    const totalResponses = types.reduce((s, t) => s + t.responses, 0);
    for (const t of types) t.share = totalResponses > 0 ? t.responses / totalResponses : 0;
    const otherResponses = types.find((t) => t.type === "other")?.responses ?? 0;
    const meta = channelMeta(channel.model_id);
    return {
      model_id: channel.model_id,
      short: channel.short || meta.short,
      weightPct: channel.weightPct,
      answers,
      citedAnswers,
      citeRate: answers > 0 ? citedAnswers / answers : 0,
      types: types.filter((t) => t.type !== "other"),
      otherResponses,
    };
  });
}
