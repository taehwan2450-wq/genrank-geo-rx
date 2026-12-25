import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DoorCheck from "@/components/DoorCheck";
import { DOOR_DATA, getDoorRankings } from "@/lib/door-rankings";
import { getLiveAudit } from "@/lib/live-audit";
import {
  DOOR_CATEGORIES,
  DOOR_CATEGORY_BY_KEY,
  doorCategoryPath,
  doorProductPath,
  doorQuestionPath,
  fmtCm,
  genrankCategoryHref,
} from "@/lib/door-products";
import { ogImageUrl, ownItem, toItemLite } from "@/lib/door-view";
import questionsJson from "@/data/door-questions.json";
import { SITE_URL } from "@/lib/catalog-specs";
import "../../door-check.css";


export function generateStaticParams() {
  return DOOR_CATEGORIES.map((c) => ({ key: c.key }));
}

function decodeKey(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const cat = DOOR_CATEGORY_BY_KEY[decodeKey(key)];
  if (!cat) return {};
  const title = `${cat.label} AI 추천 — 냉장고·세탁건조기 문 통과 판정 | 기사님이 그냥 돌아갔습니다`;
  const description = `GenRank.com AI 답변에서 자주 추천된 ${cat.label}(${cat.short}) 제품을 모아 현관문·복도·방문 통과를 계산합니다. ${cat.blurb}`;
  const og = ogImageUrl({
    kicker: `카테고리 · ${cat.label}`,
    title: `${cat.label} AI 추천`,
    sub: `${cat.short} 제품을 현관문·복도·방문 폭으로 통과 판정 · ${cat.blurb}`,
    meta: "출처: GenRank.com · 제조사 공식 규격 · AI 답변 3,496편 실측",
  });
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: `/category/${encodeURIComponent(cat.key)}` },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: `/category/${encodeURIComponent(cat.key)}`,
      siteName: "기사님이 그냥 돌아갔습니다",
      images: [{ url: og, width: 1200, height: 630, alt: `${cat.label} AI 추천 문 통과 판정` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

const questions = questionsJson.questions as { slug: string; question: string; categoryLabel: string }[];

export default async function CategoryPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const cat = DOOR_CATEGORY_BY_KEY[decodeKey(key)];
  if (!cat) notFound();
  const rankings = await getDoorRankings();
  const live = await getLiveAudit();
  const items = rankings.items.filter((i) => i.catKey === cat.key);
  if (!items.length) notFound();
  const first = items[0];
  const pickerItems = [...items.map(toItemLite), ownItem()];
  const relatedQuestions = cat.key === "products-home-appliances-major" ? questions.filter((q) => q.categoryLabel === "대형 가전") : [];

  return (
    <div className="dc">
      <nav className="crumbs wrap" aria-label="위치">
        <Link href="/">기사님이 그냥 돌아갔습니다</Link>
        <span aria-hidden>›</span>
        <span aria-current="page">{cat.label}</span>
      </nav>
      <DoorCheck
        items={pickerItems}
        data={DOOR_DATA}
        live={live}
        weekStart={rankings.weekStart}
        initialItem={first.id}
        showData={false}
        heading={{ h1: `${cat.label} AI 추천`, lead: `${cat.short} · ${cat.blurb}` }}
      />

      <main>
        <section className="wrap info" aria-label={`${cat.label} 제품 목록`}>
          <div className="panel" data-testid="category-products">
            <h2>{cat.label} 제품 {items.length}개</h2>
            <div className="prod-grid">
              {items.map((i) => (
                <Link key={i.slug} className="prod-card" href={doorProductPath(i.slug)} data-testid={`product-card-${i.slug}`}>
                  <b>{i.name}</b>
                  <span>
                    {i.kind} · {fmtCm(i.w)}×{fmtCm(i.d)}cm
                  </span>
                  <span>
                    {i.cat} {i.rank}위 · {i.weekIso} 측정 ({i.source === "live" ? "실시간" : "저장본"})
                  </span>
                  <span>
                    AI 답변 {i.all}편 중 크기 언급 {i.cm}편
                  </span>
                </Link>
              ))}
            </div>
            <p className="note" style={{ marginTop: 10 }}>
              <a href={genrankCategoryHref(cat.key)} target="_blank" rel="noopener noreferrer">
                GenRank {cat.label} 전체 순위 보기 ↗
              </a>
            </p>
          </div>

          {relatedQuestions.length ? (
            <div className="panel" data-testid="category-questions">
              <h2>{cat.label} 대표 질문</h2>
              <div className="chips">
                {relatedQuestions.map((q) => (
                  <Link key={q.slug} className="chip" href={doorQuestionPath(q.slug)}>
                    {q.question}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="panel">
            <h2>다른 카테고리</h2>
            <div className="chips">
              {DOOR_CATEGORIES.filter((c) => c.key !== cat.key).map((c) => (
                <Link key={c.key} className="chip" href={doorCategoryPath(c.key)}>
                  {c.label} · {c.short}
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
          . AI 답변 집계는 2026년 11월 29일~12월 20일 4주, {DOOR_DATA.meta.questions}개 질문 · 정상 답변{" "}
          {DOOR_DATA.meta.answersOk.toLocaleString("en-US")}편 원문에서 통과 폭·반입 표현은 키워드로 집계하고, 제품 크기 언급 수는 원문을 직접
          읽어 판정한 값이에요. 순위는 제품별 측정 주 기준이에요.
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
