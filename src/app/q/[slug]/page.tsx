import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DoorCheck from "@/components/DoorCheck";
import { DOOR_DATA, getDoorRankings } from "@/lib/door-rankings";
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
  const title = `${q.question} — AI 답변 ${q.answers}편 중 문 폭을 말한 답변 ${q.passageAnswers}편 | 기사님이 그냥 돌아갔습니다`;
  const description = `GenRank.com AI 답변 ${q.answers}편을 직접 판독: 통로 폭·복도 폭·현관 폭·문 폭·문틀·반입 표현이 나온 답변은 ${q.passageAnswers}편. 이 질문에서 자주 추천된 가전의 가로·깊이를 현관문·복도·방문 폭으로 통과 판정합니다.`;
  const og = ogImageUrl({
    kicker: `대표 질문 · ${q.categoryLabel}`,
    title: q.question,
    sub: `AI 답변 ${q.answers}편 중 통로·문 폭·반입 표현이 나온 답변 ${q.passageAnswers}편 · 자주 추천된 제품의 문 통과 판정`,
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
  const withMentions = rankings.items
    .map((i) => ({ item: i, mentions: q.products[i.slug]?.mentions ?? 0, size: q.products[i.slug]?.sizeMentions ?? 0 }))
    .filter((x) => x.mentions > 0)
    .sort((a, b) => b.mentions - a.mentions || b.size - a.size);
  const related = withMentions[0];
  const initial = related?.item.id ?? rankings.items[0].id;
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
        initialItem={initial}
        showData={false}
        heading={{
          h1: q.question,
          lead: `AI 답변 ${q.answers}편 중 통로·복도·현관·문 폭·문틀·반입 표현이 나온 답변 ${q.passageAnswers}편 · ${q.categoryLabel}`,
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
                통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입 표현이 나온 답변 {q.passageAnswers}편 (정규식 집계)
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
              <h2>문 폭·반입을 말한 AI 답변 원문</h2>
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
          {DOOR_DATA.meta.answersOk.toLocaleString("en-US")}편 원문을 직접 판독한 값이에요.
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
