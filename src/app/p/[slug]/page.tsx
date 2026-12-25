import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DoorCheck from "@/components/DoorCheck";
import { DOOR_DATA, getDoorRankings, getSnapshotDoorRankings } from "@/lib/door-rankings";
import { getLiveAudit } from "@/lib/live-audit";
import {
  DOOR_CATEGORIES,
  DOOR_CATEGORY_BY_KEY,
  DOOR_PRODUCTS,
  DOOR_PRODUCT_BY_SLUG,
  doorCategoryPath,
  doorProductPath,
  fmtCm,
  genrankCategoryHref,
  genrankEntityHref,
  genrankQuestionHref,
} from "@/lib/door-products";
import { ogImageUrl, toItemLite } from "@/lib/door-view";
import { SITE_URL } from "@/lib/catalog-specs";
import "../../door-check.css";


export function generateStaticParams() {
  return DOOR_PRODUCTS.map((p) => ({ slug: p.slug }));
}

function decodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const spec = DOOR_PRODUCT_BY_SLUG[decodeSlug(slug)];
  if (!spec) return {};
  const snap = getSnapshotDoorRankings().items.find((i) => i.slug === spec.slug);
  const rankPart = snap?.rank ? `${spec.cat} ${snap.rank}위` : spec.cat;
  const title = `${spec.name} ${spec.kind} ${fmtCm(spec.w)}×${fmtCm(spec.d)}cm — 현관·복도·방문 통과 판정 | 기사님이 그냥 돌아갔습니다`;
  const description = `${spec.name}(${spec.kind}) 공식 크기 가로 ${fmtCm(spec.w)}cm × 깊이 ${fmtCm(spec.d)}cm × 높이 ${fmtCm(spec.h)}cm. GenRank AI 답변 ${snap?.all ?? 0}편 중 이 제품 자체 크기를 말한 답변 ${snap?.cm ?? 0}편(${rankPart}, ${snap?.weekIso ?? "2026-52주"} 측정). 현관문·복도·방문 폭을 넣으면 통과 여부와 모자란 cm를 계산합니다.`;
  const og = ogImageUrl({
    kicker: `제품 · ${spec.cat}${snap?.rank ? ` ${snap.rank}위` : ""}`,
    title: `${spec.name} ${spec.kind}`,
    sub: `가로 ${fmtCm(spec.w)}cm × 깊이 ${fmtCm(spec.d)}cm × 높이 ${fmtCm(spec.h)}cm · AI 답변 ${snap?.all ?? 0}편 중 이 제품 크기를 말한 답변 ${snap?.cm ?? 0}편 · ${snap?.weekIso ?? "2026-52주"} 측정`,
    meta: `제조사 공식 스펙 ${spec.specSource.split(" (")[0]} · 출처: GenRank.com`,
  });
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: `/p/${encodeURIComponent(spec.slug)}` },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: `/p/${encodeURIComponent(spec.slug)}`,
      siteName: "기사님이 그냥 돌아갔습니다",
      images: [{ url: og, width: 1200, height: 630, alt: `${spec.name} 문 통과 판정` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const spec = DOOR_PRODUCT_BY_SLUG[decodeSlug(slug)];
  if (!spec) notFound();
  const rankings = await getDoorRankings();
  const live = await getLiveAudit();
  const item = rankings.items.find((i) => i.slug === spec.slug);
  if (!item) notFound();
  const cat = DOOR_CATEGORY_BY_KEY[spec.catKey];
  const siblings = rankings.items.filter((i) => i.catKey === spec.catKey && i.slug !== spec.slug);
  const questionSlug =
    spec.id === "fridge" || spec.catKey !== "products-home-appliances-major"
      ? "home-appliances-major-best-refrigerator"
      : "home-appliances-major-best-washing-machine";

  return (
    <div className="dc">
      <nav className="crumbs wrap" aria-label="위치">
        <Link href="/">기사님이 그냥 돌아갔습니다</Link>
        <span aria-hidden>›</span>
        <Link href={doorCategoryPath(spec.catKey)}>{cat?.label ?? spec.cat}</Link>
        <span aria-hidden>›</span>
        <span aria-current="page">{spec.name}</span>
      </nav>
      <DoorCheck
        items={[toItemLite(item)]}
        data={DOOR_DATA}
        live={live}
        weekStart={rankings.weekStart}
        initialItem={item.id}
        hideItemPicker
        showData={false}
        heading={{
          h1: spec.name,
          lead: `${spec.kind} · 가로 ${fmtCm(spec.w)}cm × 깊이 ${fmtCm(spec.d)}cm × 높이 ${fmtCm(spec.h)}cm (제조사 공식 규격)`,
        }}
      />

      <main>
        <section className="wrap info" aria-label="제품 규격과 AI 답변 실측">
          <div className="panel" data-testid="product-spec-panel">
            <h2>규격·순위·AI 답변</h2>
            <dl className="kv">
              <dt>제조사 공식 크기</dt>
              <dd>
                가로 {fmtCm(spec.w)}cm × 깊이 {fmtCm(spec.d)}cm × 높이 {fmtCm(spec.h)}cm
              </dd>
              <dt>공식 스펙 출처</dt>
              <dd>
                {spec.specSource}
                {spec.specUrl ? (
                  <>
                    {" "}
                    ·{" "}
                    <a href={spec.specUrl} target="_blank" rel="noopener noreferrer" data-testid="spec-source-link">
                      제조사 공식 페이지 ↗
                    </a>
                  </>
                ) : null}
              </dd>
              <dt>GenRank 순위</dt>
              <dd>
                {item.rank > 0 ? (
                  <>
                    {item.cat} {item.rank}위
                    {item.score !== null ? ` · 점수 ${item.score}` : ""}
                    {item.previousRank !== null ? ` · 전주 ${item.previousRank}위` : ""}
                  </>
                ) : (
                  "이번 주 카테고리 순위 없음"
                )}{" "}
                ·{" "}
                <a href={genrankCategoryHref(spec.catKey)} target="_blank" rel="noopener noreferrer">
                  GenRank {item.cat} 순위 ↗
                </a>
              </dd>
              <dt>측정 주</dt>
              <dd data-testid="product-week">
                {item.weekFull} · {item.source === "live" ? "GenRank API 실시간 응답" : "미리 저장한 순위 저장본"}
              </dd>
              <dt>GenRank 원문</dt>
              <dd>
                <a href={item.entityUrl} target="_blank" rel="noopener noreferrer" data-testid="product-entity-link">
                  genrank.com/ko-kr/e/{item.genrankSlug} ↗
                </a>
              </dd>
              <dt>AI 답변 등장</dt>
              <dd data-testid="product-ai-stat">
                이 제품이 나온 AI 답변 {item.all}편 중 이 제품 자체 크기를 말한 답변 {item.cm}편 (원문 직접 판독)
              </dd>
              <dt>질문 원문</dt>
              <dd>
                <a href={genrankQuestionHref(questionSlug)} target="_blank" rel="noopener noreferrer">
                  GenRank 질문 “{questionSlug.includes("refrigerator") ? "1인 가구용 소형 냉장고 추천해 줘" : "세탁기 건조기 일체형 괜찮은 제품 추천해 줘"}” ↗
                </a>
              </dd>
            </dl>
          </div>

          <div className="panel" data-testid="related-products">
            <h2>같은 카테고리 제품</h2>
            <div className="chips">
              <Link className="chip primary" href={doorCategoryPath(spec.catKey)}>
                {cat?.label ?? spec.cat} 전체 보기
              </Link>
              {siblings.map((s) => (
                <Link key={s.slug} className="chip" href={doorProductPath(s.slug)}>
                  {s.name} · {s.cat} {s.rank}위 ({s.weekIso})
                </Link>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>다른 카테고리</h2>
            <div className="chips">
              {DOOR_CATEGORIES.map((c) => (
                <Link key={c.key} className="chip" href={doorCategoryPath(c.key)}>
                  {c.label} · {c.short}
                </Link>
              ))}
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
          읽어 판정한 값이에요.
        </p>
        <p>
          제품 크기는 제조사 공식 규격이고 포장 크기는 확인하지 않았어요. 문짝을 떼면 폭이 4cm 늘어난다고 가정했어요(가정값). 포장과 손
          여유 6cm도 가정값이에요. 문 높이, 엘리베이터, 계단, 손잡이는 보지 않으니 구매 전에 판매처에 확인하세요.
        </p>
        <p className="nav-links">
          <Link href="/">첫 화면 계산기</Link>
          <Link href="/audit">AI 답변 원문 실측 분석표</Link>
          {DOOR_PRODUCTS.slice(0, 3).map((p) => (
            <a key={p.slug} href={genrankEntityHref(p.genrankSlug)} target="_blank" rel="noopener noreferrer">
              {p.name} GenRank ↗
            </a>
          ))}
        </p>
      </footer>
    </div>
  );
}
