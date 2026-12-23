import type { Metadata } from "next";
import DoorCheck from "@/components/DoorCheck";
import { SITE_URL } from "@/lib/catalog-specs";
import type { ItemLite } from "@/lib/door-calc";
import { DOOR_DATA, getDoorRankings } from "@/lib/door-rankings";
import { genrankCategoryUrl, genrankEntityUrl } from "@/lib/catalog-specs";
import "./door-check.css";

const TITLE = "기사님이 그냥 돌아갔습니다 — AI 추천 가전, 우리 집 현관·복도·방문 통과 판정";
const DESCRIPTION =
  "AI가 추천한 냉장고·세탁건조기·TV가 우리 집 현관문, 복도, 방문을 통과하는지 확인하는 도구. 폭 세 개를 넣으면 파란 평면도 위에서 배송 상자가 움직이다가 막히는 곳에 멈추고 몇 cm 모자란지 알려 줍니다. GenRank.com AI 답변 3,496편 실측에서 통로·복도·현관·문 폭·반입 표현이 나온 답변은 17편뿐이었습니다.";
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

const ENTITY_FOOTER_LINKS = [
  { slug: "lg-트롬-오브제컬렉션-워시콤보", name: "LG 트롬 워시콤보" },
  { slug: "lg-b182w13", name: "LG B182W13" },
  { slug: "samsung-s95h-oled", name: "삼성 S95H OLED" },
];

export default async function Home() {
  const rankings = await getDoorRankings();
  const items: ItemLite[] = [
    ...rankings.items.map((i) => ({
      id: i.id,
      n: i.name,
      k: i.kind,
      w: i.w,
      d: i.d,
      slug: i.slug,
      cat: i.cat,
      rank: i.rank,
      all: i.all,
      cm: i.cm,
      entityUrl: i.entityUrl,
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

  return (
    <div className="dc">
      <DoorCheck items={items} data={DOOR_DATA} />
      <footer className="wrap src" data-testid="footer-source">
        <p>
          출처:{" "}
          <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
            <strong>GenRank.com</strong>
          </a>
          . 답변 집계는 2026년 11월 29일~12월 20일 4주, {DOOR_DATA.meta.questions}개 질문 · 정상 답변{" "}
          {DOOR_DATA.meta.answersOk.toLocaleString("en-US")}편. 순위는 {rankings.weekFull} 기준
          {rankings.source === "live" ? "" : " 저장본"}이에요.
        </p>
        <p>
          키워드로 센 값이라 다른 말로 표현한 답변은 빠졌을 수 있어요. 제품 크기는 제조사 공식 규격이고 포장 크기는 확인하지 않았어요.
        </p>
        <p>
          계산은 제품을 세운 채 옮기고, 복도에서 방으로 직각으로 한 번 꺾는 경우예요. 문짝을 떼면 폭이 4cm 늘어난다고 가정했어요(가정값).
          포장과 손 여유 6cm도 가정값이에요. 문 높이, 엘리베이터, 계단, 손잡이는 보지 않으니 구매 전에 판매처에 확인하세요.
        </p>
        <p className="entity-links">
          <span>GenRank 원문:</span>
          {ENTITY_FOOTER_LINKS.map((e) => (
            <a key={e.slug} href={genrankEntityUrl(e.slug)} target="_blank" rel="noopener noreferrer">
              {e.name} ↗
            </a>
          ))}
          <span>카테고리:</span>
          <a href={genrankCategoryUrl("products-home-appliances-major")} target="_blank" rel="noopener noreferrer">
            대형 가전 ↗
          </a>
          <a href={genrankCategoryUrl("products-electronics-tvs")} target="_blank" rel="noopener noreferrer">
            TV·디스플레이 ↗
          </a>
        </p>
        <p>
          <a className="audit-link" href="/audit">
            AI 답변 원문 3,496편 실측 분석표 전체 보기 →
          </a>
        </p>
      </footer>
    </div>
  );
}
