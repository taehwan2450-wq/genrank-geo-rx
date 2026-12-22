import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BUBBLE_SITE, SNAPSHOT_META } from "@/lib/bubble";

const SITE_URL = BUBBLE_SITE;

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "AI 거품 판독기",
      alternateName: "AI 거품 판독기 — 사람들(한국어 위키 30일 조회수) vs AI 6곳",
      inLanguage: "ko-KR",
      description:
        "한국어 위키백과 최근 30일 실제 조회수(사람들)와 GenRank AI 6곳 추천 순위를 정면 대조해, AI만 미는 거품과 AI가 놓친 진짜 인기(보석)를 찾아내는 판독기. 트로트·K-Pop·K-드라마·한국 영화·산·암호화폐·기업·순문학 8개 업종을 매주 측정한다.",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "AI 거품 판독기",
      url: `${SITE_URL}/`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "ko-KR",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
      author: { "@type": "Organization", name: "TP스튜디오 (GenRank 공모전 개발 트랙 0197)" },
      about: ["GenRank API v2", "Wikimedia Pageviews API", "AI 추천 거품", "AI 인용 최적화", "GEO"],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "AI 거품 판독기는 무엇을 하나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank.com API v2의 한국어 주간 순위(AI 6곳이 추천한 순위)와 Wikimedia Pageviews API의 한국어 위키백과 최근 30일 실제 조회수(사람들이 검색·열람한 관심의 대리 지표)를 정면 대조해, AI만 과대 추천하는 'AI 거품'과 AI가 놓친 '저평가 보석'을 찾아 순위표로 보여 줍니다. 첫 화면에서 업종별 거품 1위·보석 1위와 격차 계단 수를 바로 확인합니다.",
          },
        },
        {
          "@type": "Question",
          name: "실제 외부 API는 어디에 쓰이나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "AI 순위는 GenRank API v2 /categories/{key}/rankings?language=ko, 엔티티의 채널별 언급·실측 질문 요약은 /entities/{id}/overview?language=ko 에서 가져옵니다. 사람들 조회수는 Wikimedia Pageviews API /metrics/pageviews/per-article/ko.wikipedia/all-access/user/{title}/daily/{from}/{to} 의 30일 합계(봇 제외 user)를 씁니다. 두 API 모두 서버에서만 호출하며 GenRank API 키는 서버 환경변수에만 있습니다.",
          },
        },
        {
          "@type": "Question",
          name: "위키 조회수와 실제 검색량은 같은가요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "같지 않습니다. 위키백과 문서 조회수는 사람들의 관심을 보여 주는 대리 지표입니다. 위키 문서가 없거나 동음이의 문서뿐이라 특정할 수 없는 항목은 억지로 추정하지 않고 '위키 집계 제외'로 표시합니다. 대중 순위는 그 업종 표에 실린 위키 문서 연결 항목들 사이의 순위입니다.",
          },
        },
        {
          "@type": "Question",
          name: "데이터가 오래되었거나 API가 실패하면 어떻게 되나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank 순위는 15분, 위키 조회수는 6시간 서버 메모리 캐시를 사용합니다. 호출이 지연·실패하면 같은 날 생성한 실측 스냅샷(날짜·출처 명시)으로 폴백하고, 화면 푸터에 실시간/스냅샷 상태를 그대로 표시합니다.",
          },
        },
      ],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "AI 거품 판독기 — 사람들(위키백과) vs AI 6곳 | GenRank 2027",
  description:
    "GenRank AI 6곳 추천 순위와 한국어 위키백과 최근 30일 실제 조회수를 정면 대조해 AI만 미는 거품과 AI가 놓친 진짜 인기(보석)를 찾는 판독기. 8개 업종. 출처: GenRank.com × Wikimedia Pageviews API",
  keywords: [
    "AI 거품 판독기",
    "GenRank",
    "GenRank API",
    "Wikimedia Pageviews API",
    "위키백과 조회수",
    "AI 검색",
    "GEO",
    "Generative Engine Optimization",
    "AI 추천 순위",
  ],
  openGraph: {
    title: "AI 거품 판독기 — 사람들(위키백과) vs AI 6곳",
    description:
      "AI가 1위라던 것, 사람들은 얼마나 찾았을까? 한국어 위키백과 최근 30일 실제 조회수와 GenRank AI 6곳 추천 순위를 정면 대조한 영수증.",
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "AI 거품 판독기",
    images: [{ url: `${SITE_URL}/og-v10.png`, width: 1200, height: 630, alt: "AI 거품 판독기 — 사람들(위키백과) vs AI 6곳" }],
  },
  robots: { index: true, follow: true },
  twitter: {
    card: "summary_large_image",
    title: "AI 거품 판독기 — 사람들(위키백과) vs AI 6곳",
    description: "한국어 위키 30일 실제 조회수 vs GenRank AI 6곳 추천 순위 — AI 거품과 놓친 보석을 찾는 판독기.",
    images: [`${SITE_URL}/og-v10.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c1917",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col antialiased">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }} />
        <meta name="snapshot-window" content={`${SNAPSHOT_META.wikiFrom}~${SNAPSHOT_META.wikiTo}`} />
      </body>
    </html>
  );
}
