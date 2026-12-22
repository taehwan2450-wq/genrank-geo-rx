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
      name: "AI 거품 판독기 — 발행 전 10초 팩트 영수증",
      alternateName: "AI 거품 판독기 — AI 6곳 추천 무게 vs 사람들(한국어 위키 30일 조회수) 무게 실측 저울",
      inLanguage: "ko-KR",
      description:
        "AI 6곳 추천 순위(GenRank.com)를 한국어 위키백과 최근 30일 실제 조회수와 실측 저울에 달아 '거품 경보'와 '과소평가 보석'을 판정하는 발행 전 10초 팩트 영수증. 트로트·K-Pop·K-드라마·한국 영화·산·암호화폐·기업·순문학 8개 업종 112개 항목을 매주 실측한다.",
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
      about: ["GenRank API v2", "Wikimedia Pageviews API", "AI 추천 거품", "AI 인용 최적화", "GEO", "팩트체크 영수증"],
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
            text: "GenRank.com API v2의 한국어 주간 순위(AI 6곳이 추천한 순위)와 Wikimedia Pageviews API의 한국어 위키백과 최근 30일 실제 조회수(사람들이 찾은 관심의 대리 지표)를 한 대의 실측 저울에 올려, 어느 쪽이 얼마나 무거운지 기울여 보여 주고 '거품 경보' 또는 '과소평가 보석' 판정 영수증을 뽑습니다. 영수증에는 복붙용 기사 팩트체크 리드문과 콘텐츠 제목 3안, 다음 주 점검 일정(.ics)이 붙습니다.",
          },
        },
        {
          "@type": "Question",
          name: "업종이나 항목마다 다른 화면과 공유 이미지를 보여 주나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "네. 8개 업종(/?c={업종})마다 실측값으로 만든 동적 title·meta description·og:image(/api/og?layout=category)를 제공하고, 위키 문서가 연결된 103개 항목(/bubble/{업종}/{항목})마다 별도의 동적 title·description·og:image(/api/og?layout=bubble)를 제공합니다. 저울에 올릴 항목은 업종 안에서 직접 고를 수 있습니다.",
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
  title: "AI 거품 판독기 — 발행 전 10초 팩트 영수증 | GenRank 2027",
  description:
    "AI 6곳 추천 순위(GenRank.com)를 한국어 위키백과 최근 30일 실제 조회수와 실측 저울에 달아 거품 경보와 과소평가 보석을 판정하는 발행 전 10초 팩트 영수증. 8개 업종 112개 항목. 출처: GenRank.com × Wikimedia Pageviews API",
  keywords: [
    "AI 거품 판독기",
    "발행 전 10초 팩트 영수증",
    "실측 저울",
    "GenRank",
    "GenRank API",
    "Wikimedia Pageviews API",
    "위키백과 조회수",
    "AI 검색",
    "GEO",
    "Generative Engine Optimization",
    "AI 추천 순위",
    "팩트체크",
  ],
  openGraph: {
    title: "AI 거품 판독기 — 발행 전 10초 팩트 영수증",
    description:
      "AI가 1위라던 것, 사람들은 얼마나 찾았을까? AI 6곳 추천 무게와 한국어 위키백과 최근 30일 실제 조회수 무게를 다는 실측 저울과 판정 영수증.",
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "AI 거품 판독기",
    images: [{ url: `${SITE_URL}/og-v11.png`, width: 1200, height: 630, alt: "AI 거품 판독기 — AI 6곳 추천 vs 한국어 위키 30일 실제 조회수 실측 저울" }],
  },
  robots: { index: true, follow: true },
  twitter: {
    card: "summary_large_image",
    title: "AI 거품 판독기 — 발행 전 10초 팩트 영수증",
    description: "AI 6곳 추천을 한국어 위키 30일 실제 조회수와 실측 저울에 달아 판정하는 발행 전 10초 팩트 영수증.",
    images: [`${SITE_URL}/og-v11.png`],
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
