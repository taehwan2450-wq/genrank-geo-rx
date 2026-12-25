import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DoorCheck from "@/components/DoorCheck";
import { DOOR_DATA, getDoorRankings } from "@/lib/door-rankings";
import { getLiveAudit } from "@/lib/live-audit";
import { doorProductPath, doorQuestionPath, genrankQuestionHref } from "@/lib/door-products";
import { ogImageUrl, ownItem, toItemLite } from "@/lib/door-view";
import questionsJson from "@/data/door-questions.json";
import { SITE_URL } from "@/lib/catalog-specs";
import "../../door-check.css";


interface QuestionEntry {
  slug: string;
  question: string;
  categoryLabel: string;
  answers: number;
  weeks: string[];
  models: { model: string; answers: number }[];
  passageAnswers: number;
  quotes: { week: string; model: string; term: string; excerpt: string }[];
  products: Record<string, { mentions: number; sizeMentions: number }>;
}

const questions = questionsJson.questions as QuestionEntry[];
const BY_SLUG: Record<string, QuestionEntry> = Object.fromEntries(questions.map((q) => [q.slug, q]));

/**
 * 질문 페이지마다 서로 다른 meta description. 모두 그 질문 주제·답변 수·통과 폭·반입 표현 수·핵심 내용에 맞춘 문장이다.
 * 통과 폭·반입 표현 수는 정규식 키워드 집계이고, 제품 크기 언급 수는 원문 직접 판독 값이다.
 */
const QUESTION_DESCRIPTIONS: Record<string, string> = {
  "home-appliances-major-best-refrigerator":
    "1인 가구용 소형 냉장고 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 1편(복도 폭, 키워드로 집계). 삼성 RT20FARL3S9 10편·LG B182W13 7편·LG B124W14 4편 등 5개 냉장고가 자주 등장했습니다. 공식 가로·깊이로 현관문·복도·방문 통과를 계산합니다.",
  "home-appliances-major-best-washing-machine":
    "세탁기 건조기 일체형 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 6편(문 폭·문 너비, 키워드로 집계). LG 트롬 워시콤보 24편·LG 트롬 워시콤보 FC2521 10편·삼성 WD90H25BHW 3편이 등장했고, 세탁실 문 폭과 깊이를 실측하라고 안내합니다.",
  "home-appliances-major-best-kimchi-refrigerator":
    "스탠드형 김치냉장고 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 1편(복도 폭, 키워드로 집계). 수록된 9개 제품은 이 답변들에 나오지 않아 직접 입력으로 시작하며, 원문은 현관·복도 폭과 문 열리는 공간을 확인하라고 안내합니다.",
  "home-appliances-major-transactional-air-conditioner":
    "원룸용 가성비 벽걸이 에어컨 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 0편(키워드로 집계). 에어컨은 수록 제품이 아니어서 직접 입력으로 시작합니다. 본체 가로·깊이로 현관문·복도 통과를 계산해 보세요.",
  "home-appliances-major-best-dishwasher":
    "4인 가족 12인용 식기세척기 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 0편(키워드로 집계). 식기세척기는 수록 제품이 없어 직접 입력으로 시작합니다. 제품 가로·깊이로 주방 진입 폭을 계산해 보세요.",
  "home-appliances-major-best-clothing-care":
    "의류관리기 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 0편(키워드로 집계). 의류관리기는 수록 제품이 없어 직접 입력으로 시작합니다. 세로로 긴 제품이라 문 높이와 현관문 폭을 함께 확인하세요.",
  "home-appliances-major-best-induction":
    "인덕션 전기레인지 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 0편(키워드로 집계). 인덕션은 수록 제품이 없어 직접 입력으로 시작합니다. 빌트인·스탠드형 본체 크기로 반입 폭을 계산해 보세요.",
  "home-furniture-best-sofa":
    "패브릭 소파 브랜드 추천 AI 답변 26편 중 통과 폭·반입을 말한 답변은 1편(반입, 키워드로 집계) — 소파 폭과 현관·엘리베이터 반입 치수를 확인하라는 조언. 소파는 수록 제품이 없어 직접 입력으로 시작합니다.",
  "home-storage-best-shelving-hanger":
    "베란다 창고 조립식 선반 추천 AI 답변 18편 중 통과 폭·반입을 말한 답변은 2편(문틀·문 폭, 키워드로 집계). 선반은 수록 제품이 없어 직접 입력으로 시작하며, 원문은 창고 문틀과 벽 간격을 재라고 안내합니다.",
  "rental-best-general-2":
    "안마의자 렌탈 추천 AI 답변 18편 중 통과 폭·반입을 말한 답변은 2편(통로 폭·문 폭, 키워드로 집계). 안마의자는 수록 제품이 없어 직접 입력으로 시작합니다. 누웠을 때 170cm 이상 길어질 수 있어 현관문·방문 폭과 회전 공간을 재야 합니다.",
  "home-furniture-best-dining-table":
    "4인용 식탁 브랜드 추천 AI 답변 18편 중 통과 폭·반입을 말한 답변은 1편(통로 폭, 키워드로 집계). 식탁은 수록 제품이 없어 직접 입력으로 시작합니다. 의자까지 놓은 상태의 통로를 재라는 조언이 있었습니다.",
  "home-best-general-3":
    "혼수 가전·가구 브랜드 추천 AI 답변 18편 중 통과 폭·반입을 말한 답변은 1편(현관 폭, 키워드로 집계). 수록된 9개 제품은 이 답변들에 나오지 않아 직접 입력으로 시작합니다. 원문은 엘리베이터·현관 폭을 확인한 뒤 주문하라고 안내합니다.",
};

/**
 * 기본 선택 제품.
 * - 이 질문 답변에 나온 수록 제품이 있으면 가장 많이 언급된 제품
 * - 없으면 세탁기 질문만 워시콤보, 그 밖의 질문(김치냉장고·소파·식탁·선반·안마의자·에어컨 등)은 '직접 입력'(own)으로 시작해
 *   세탁기가 기본 선택되거나 수록 제품이 아닌 제품이 선택되는 모순을 막는다.
 */
function defaultItemId(q: QuestionEntry, topItemId: string | undefined): string {
  if (topItemId) return topItemId;
  if (q.slug.includes("washing-machine")) return "washer";
  return "own";
}

export function generateStaticParams() {
  return questions.map((q) => ({ slug: q.slug }));
}

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function modelLabel(id: string): string {
  const last = id.split("/").pop() ?? id;
  const map: Record<string, string> = {
    "claude-haiku-5.5": "Claude Haiku 5.5",
    "google-ai-overview": "Google AI 개요",
    "google-ai-mode": "Google AI 모드",
    "naver-ai-mode": "네이버 AI탭",
    "naver-ai-overview": "네이버 AI 브리핑",
    "gpt-6-luna": "GPT-6 Luna",
    "gemini-3.5-flash-lite": "Gemini 3.5 Flash-Lite",
    "bing-copilot": "Bing Copilot",
  };
  return map[last] ?? last;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const q = BY_SLUG[decodeSlug(slug)];
  if (!q) return {};
  const title = `${q.question} — AI 답변 ${q.answers}편 중 통과 폭·반입을 말한 답변 ${q.passageAnswers}편 | 기사님이 그냥 돌아갔습니다`;
  const description =
    QUESTION_DESCRIPTIONS[q.slug] ??
    `GenRank.com AI 답변 ${q.answers}편을 키워드로 집계: 통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입 표현이 나온 답변은 ${q.passageAnswers}편. 이 질문에서 자주 추천된 가전의 가로·깊이로 현관문·복도·방문 통과를 판정합니다.`;
  const og = ogImageUrl({
    kicker: `대표 질문 · ${q.categoryLabel}`,
    title: q.question,
    sub: `AI 답변 ${q.answers}편 중 통과 폭·반입 표현이 나온 답변 ${q.passageAnswers}편 · 문 통과 판정`,
    meta: "출처: GenRank.com · AI 답변 원문 3,496편 실측",
  });
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: `/q/${encodeURIComponent(q.slug)}` },
    openGraph: {
      title,
      description,
      type: "article",
      locale: "ko_KR",
      url: `/q/${encodeURIComponent(q.slug)}`,
      siteName: "기사님이 그냥 돌아갔습니다",
      images: [{ url: og, width: 1200, height: 630, alt: `${q.question} AI 답변 실측` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function QuestionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = BY_SLUG[decodeSlug(slug)];
  if (!q) notFound();
  const rankings = await getDoorRankings();
  const live = await getLiveAudit();
  const withMentions = rankings.items
    .map((i) => ({ item: i, mentions: q.products[i.slug]?.mentions ?? 0, size: q.products[i.slug]?.sizeMentions ?? 0 }))
    .filter((x) => x.mentions > 0)
    .sort((a, b) => b.mentions - a.mentions || b.size - a.size);
  const related = withMentions[0];
  const initial = defaultItemId(q, related?.item.id);
  const pickerItems = [...rankings.items.map(toItemLite), ownItem()];
  const otherQuestions = questions.filter((x) => x.slug !== q.slug).slice(0, 6);

  return (
    <div className="dc">
      <nav className="crumbs wrap" aria-label="위치">
        <Link href="/">기사님이 그냥 돌아갔습니다</Link>
        <span aria-hidden>›</span>
        <span>대표 질문 · {q.categoryLabel}</span>
        <span aria-hidden>›</span>
        <span aria-current="page">{q.question}</span>
      </nav>
      <DoorCheck
        items={pickerItems}
        data={DOOR_DATA}
        live={live}
        weekStart={rankings.weekStart}
        initialItem={initial}
        showData={false}
        heading={{
          h1: q.question,
          lead: `AI 답변 ${q.answers}편 중 통과 폭·반입 표현이 나온 답변 ${q.passageAnswers}편 · ${q.categoryLabel}`,
        }}
      />

      <main>
        <section className="wrap info" aria-label="질문의 AI 답변 실측">
          <div className="panel" data-testid="question-stats">
            <h2>이 질문의 AI 답변</h2>
            <dl className="kv">
              <dt>질문</dt>
              <dd>{q.question}</dd>
              <dt>정상 답변</dt>
              <dd>
                {q.answers}편 · 측정 주 {q.weeks.join(", ")}
              </dd>
              <dt>AI 모델</dt>
              <dd>{q.models.map((m) => `${modelLabel(m.model)} ${m.answers}편`).join(" · ")}</dd>
              <dt>통과 폭 표현</dt>
              <dd>
                통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입 표현이 나온 답변 {q.passageAnswers}편 (키워드로 집계)
              </dd>
              <dt>GenRank 질문 원문</dt>
              <dd>
                <a href={genrankQuestionHref(q.slug)} target="_blank" rel="noopener noreferrer" data-testid="question-genrank-link">
                  genrank.com/ko-kr/q/{q.slug} ↗
                </a>
              </dd>
            </dl>
          </div>

          {q.quotes.length ? (
            <div className="panel" data-testid="question-quotes">
              <h2>통과 폭·반입을 말한 AI 답변 원문</h2>
              <ul className="quote-list">
                {q.quotes.map((x, idx) => (
                  <li key={idx}>
                    <span className="meta">
                      {x.week} · {modelLabel(x.model)} · “{x.term}”
                    </span>
                    {x.excerpt}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="panel" data-testid="question-products">
            <h2>이 질문에 자주 나온 제품</h2>
            {withMentions.length ? (
              <div className="prod-grid">
                {withMentions.map(({ item, mentions, size }) => (
                  <Link key={item.slug} className="prod-card" href={doorProductPath(item.slug)} data-testid={`q-product-${item.slug}`}>
                    <b>{item.name}</b>
                    <span>{item.kind}</span>
                    <span>
                      이 질문 답변 {mentions}편 중 크기를 말한 답변 {size}편
                    </span>
                    <span>
                      {item.cat} {item.rank}위 · {item.weekIso} 측정
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="note">이 질문의 답변에서 door-check 수록 제품 이름은 확인되지 않았어요. 직접 입력으로 다른 제품 크기를 넣어 계산해 보세요.</p>
            )}
          </div>

          <div className="panel">
            <h2>다른 대표 질문</h2>
            <div className="chips">
              {otherQuestions.map((x) => (
                <Link key={x.slug} className="chip" href={doorQuestionPath(x.slug)}>
                  {x.question}
                </Link>
              ))}
              <Link className="chip" href="/">
                첫 화면 계산기
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="wrap src" data-testid="footer-source">
        <p>
          출처:{" "}
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
            <strong>GenRank.com</strong>
          </a>
          . 답변 집계는 2026년 11월 29일~12월 20일 4주, {DOOR_DATA.meta.questions}개 질문 · 정상 답변{" "}
          {DOOR_DATA.meta.answersOk.toLocaleString("en-US")}편 원문을 키워드(정규식)로 집계한 값이에요. 제품 크기
          언급 수만 원문을 직접 읽어 판정했습니다.
        </p>
        <p>
          제품 크기는 제조사 공식 규격이고 포장 크기는 확인하지 않았어요. 문짝을 떼면 폭이 4cm 늘어난다고 가정했어요(가정값). 포장과 손
          여유 6cm도 가정값이에요. 문 높이, 엘리베이터, 계단, 손잡이는 보지 않으니 구매 전에 판매처에 확인하세요.
        </p>
        <p className="nav-links">
          <Link href="/">첫 화면 계산기</Link>
          <Link href="/audit">AI 답변 원문 실측 분석표</Link>
        </p>
      </footer>
    </div>
  );
}
