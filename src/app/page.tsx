import type { Metadata } from "next";
import Link from "next/link";
import DoorCheck from "@/components/DoorCheck";
import { SITE_URL } from "@/lib/catalog-specs";
import { DOOR_CATEGORIES, doorCategoryPath, doorProductPath, doorQuestionPath, genrankCategoryHref, genrankEntityHref, genrankQuestionHref } from "@/lib/door-products";
import type { ItemLite } from "@/lib/door-calc";
import { DOOR_DATA, getDoorRankings } from "@/lib/door-rankings";
import { getLiveAudit } from "@/lib/live-audit";
import questionsJson from "@/data/door-questions.json";
import "./door-check.css";

const TITLE = "기사님이 그냥 돌아갔습니다 — AI 추천 가전, 우리 집 현관·복도·방문 통과 판정";
const DESCRIPTION =
  "AI가 추천한 냉장고·세탁건조기·TV가 우리 집 현관문, 복도, 방문을 통과하는지 확인하는 도구. GenRank API v2 실시간 응답에서 이번 주 AI 답변의 반입 치수 누락률을 매번 다시 계산해 보여 주고, 폭 세 개를 넣으면 막히는 곳과 모자란 cm를 알려 주며 기사님께 보낼 1장 반입 확인 카드(PNG)·후보 비교함·저장·공유 링크·다음 측정 주 알림(.ics)을 만들어 줍니다.";
const OG_IMAGE = `${SITE_URL}/og-door-check.png`;
const OG_ALT =
  "기사님이 그냥 돌아갔습니다 — AI가 추천한 가전, 우리 집 현관문·복도·방문을 통과하는지 파란 평면도 위에서 확인하는 도구";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  keywords: [
    "가전 반입",
    "가전 반입 계산기",
    "문 통과 계산기",
    "현관문 폭",
    "복도 폭",
    "방문 폭",
    "냉장고 반입",
    "세탁건조기 반입",
    "TV 반입",
    "GenRank",
    "GenRank API",
  ],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "기사님이 그냥 돌아갔습니다",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
};

const questions = questionsJson.questions as { slug: string; question: string }[];

export default async function Home() {
  const [rankings, live] = await Promise.all([getDoorRankings(), getLiveAudit()]);
  const items: ItemLite[] = [
    ...rankings.items.map((i) => ({
      id: i.id,
      n: i.name,
      k: i.kind,
      w: i.w,
      d: i.d,
      h: i.h,
      slug: i.slug,
      cat: i.cat,
      rank: i.rank,
      all: i.all,
      cm: i.cm,
      entityUrl: i.entityUrl,
      weekIso: i.weekIso,
      weekShort: i.weekShort,
      weekFull: i.weekFull,
      source: i.source,
      ranked: true,
    })),
    {
      id: "own",
      n: "직접 입력",
      k: "다른 제품",
      w: 0,
      d: 0,
      slug: "",
      cat: "",
      rank: 0,
      all: 0,
      cm: 0,
      entityUrl: "",
      ranked: false,
    },
  ];

  const appliances = rankings.items.filter((i) => i.catKey === "products-home-appliances-major");
  const tvs = rankings.items.filter((i) => i.catKey === "products-electronics-tvs");
  const itemsByCat: Record<string, typeof rankings.items> = {
    "products-home-appliances-major": appliances,
    "products-electronics-tvs": tvs,
  };

  return (
    <div className="dc">
      <DoorCheck items={items} data={DOOR_DATA} live={live} weekStart={rankings.weekStart} showLiveCard />
      <footer className="wrap src" data-testid="footer-source">
        <p>
          출처:{" "}
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
            <strong>GenRank.com</strong>
          </a>
          . 맨 위 실시간 카드와 판정 바 AI 답변 줄은 지금 GenRank API v2 응답(대표 질문 12개 · 최신 주차)에서 매번 계산하고, 답변 집계 저장본은
          2026년 11월 29일~12월 20일 4주, {DOOR_DATA.meta.questions}개 질문 · 정상 답변{" "}
          {DOOR_DATA.meta.answersOk.toLocaleString("en-US")}편. 제품 크기 언급 수는 원문을 직접 읽어 이 제품 자체의 치수를 말한 답변만
          셌어요. 순위는 제품별 측정 주 기준(가장 최근 {rankings.weekFull})이고, 그 주 응답에 없는 제품은 저장본의 측정 주를 표시해요.
        </p>
        <p>
          키워드로 센 값이라 다른 말로 표현한 답변은 빠졌을 수 있어요. 제품 크기는 제조사 공식 규격이고 포장 크기는 확인하지 않았어요.
          우리 집 문 치수와 비교함은 이 브라우저(localStorage)에만 저장되고, 공유 링크의 쿼리(?e=현관문&h=복도&r=방문&p=여유&i=제품)로도 다시 열 수 있어요.
        </p>
        <p>
          계산은 제품을 세운 채 옮기고, 복도에서 방으로 직각으로 한 번 꺾는 경우예요. 문짝을 떼면 폭이 4cm 늘어난다고 가정했어요(가정값).
          포장과 손 여유 6cm도 가정값이에요. 문 높이, 엘리베이터, 계단, 손잡이는 보지 않으니 구매 전에 판매처에 확인하세요.
        </p>

        <div className="panel" data-testid="footer-products">
          <h2>제품별로 보기</h2>
          <div className="chips">
            {rankings.items.map((i) => (
              <Link key={i.slug} className="chip" href={doorProductPath(i.slug)}>
                {i.name} · {i.cat} {i.rank}위
              </Link>
            ))}
          </div>
        </div>

        <div className="panel" data-testid="footer-categories">
          <h2>카테고리별로 보기</h2>
          <div className="chips">
            {DOOR_CATEGORIES.map((c) => (
              <Link key={c.key} className="chip" href={doorCategoryPath(c.key)}>
                {c.label} · {itemsByCat[c.key]?.length ?? 0}개 제품
              </Link>
            ))}
            <a className="chip" href={genrankCategoryHref("products-home-appliances-major")} target="_blank" rel="noopener noreferrer">
              GenRank 대형 가전 순위 ↗
            </a>
            <a className="chip" href={genrankCategoryHref("products-electronics-tvs")} target="_blank" rel="noopener noreferrer">
              GenRank TV 순위 ↗
            </a>
          </div>
        </div>

        <div className="panel" data-testid="footer-questions">
          <h2>대표 질문으로 보기</h2>
          <div className="chips">
            {questions.map((q) => (
              <Link key={q.slug} className="chip" href={doorQuestionPath(q.slug)}>
                {q.question}
              </Link>
            ))}
          </div>
        </div>

        <p className="entity-links">
          <span>GenRank 원문:</span>
          {rankings.items.slice(0, 3).map((i) => (
            <a key={i.genrankSlug} href={genrankEntityHref(i.genrankSlug)} target="_blank" rel="noopener noreferrer">
              {i.name} ↗
            </a>
          ))}
          <span>질문:</span>
          <a href={genrankQuestionHref("home-appliances-major-best-washing-machine")} target="_blank" rel="noopener noreferrer">
            세탁기 건조기 일체형 ↗
          </a>
          <a href={genrankQuestionHref("home-appliances-major-best-refrigerator")} target="_blank" rel="noopener noreferrer">
            1인 가구 소형 냉장고 ↗
          </a>
        </p>
        <p>
          <Link className="audit-link" href="/audit">
            AI 답변 원문 3,496편 실측 분석표 전체 보기 →
          </Link>
        </p>
      </footer>
    </div>
  );
}
