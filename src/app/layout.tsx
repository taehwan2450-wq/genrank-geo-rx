import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/catalog-specs";

const SITE_NAME = "기사님이 그냥 돌아갔습니다";
const TITLE = "기사님이 그냥 돌아갔습니다 — AI 추천 가전, 우리 집 현관·복도·방문 통과 판정";
const DESCRIPTION =
  "AI가 추천한 냉장고·세탁건조기·TV가 우리 집 현관문, 복도, 방문을 통과하는지 확인하는 도구. 폭 세 개를 넣으면 파란 평면도 위에서 배송 상자가 움직이다가 막히는 곳에 멈추고 몇 cm 모자란지 알려 줍니다.";

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      alternateName: "가전 반입 계산기 · 문 통과 계산기",
      inLanguage: "ko-KR",
      description: DESCRIPTION,
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Web",
      inLanguage: "ko-KR",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
      author: { "@type": "Organization", name: "TP스튜디오 (GenRank 공모전 개발 트랙 0197)" },
      about: ["GenRank API v2", "가전 반입", "현관문 폭", "복도 폭", "방문 폭", "문 통과 계산기"],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "AI가 추천한 가전이 우리 집 문을 통과하는지는 어떻게 확인하나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "현관문·복도·방문 폭 세 개와 제품 가로·깊이를 넣으면, 제품을 세운 채 옮기고 복도에서 방으로 직각으로 한 번 꺾는 경우를 기하 계산해 평면도 위에서 막히는 곳과 모자란 cm를 보여 줍니다. 포장과 손 여유 6cm, 문짝을 떼면 폭이 4cm 늘어난다는 값은 가정값입니다. 문 높이, 엘리베이터, 계단, 손잡이는 계산하지 않으니 구매 전에 판매처에 확인하세요.",
          },
        },
        {
          "@type": "Question",
          name: "화면의 제품 순위와 측정 주는 어디서 오나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank API v2의 한국어 주간 순위(GET /categories/{key}/rankings?language=ko&limit=50)를 서버에서만 호출해 대형 가전·TV 카테고리의 실제 AI 추천 항목 순위를 가져옵니다. 응답은 주 1회 갱신되는 서버 캐시에 저장하고, 새 측정 주가 오면 다시 읽습니다. API 호출이 실패하면 저장본(src/data/rankings-snapshot.json)과 그 측정 주를 조용히 보여 줍니다.",
          },
        },
        {
          "@type": "Question",
          name: "'통로 폭을 말한 답변 17편'은 어디서 나온 숫자인가요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank API v2로 받은 한국어 AI 답변 원문 3,496편(185개 질문 · 2026-11-29~2026-12-20)에서 통로 폭·복도 폭·현관 폭·문 폭·문 너비·문틀·반입 표현이 나온 답변을 중복 없이 센 값입니다. '통로 폭'만 정확히 찾으면 2편, 문 열림을 말한 답변은 110편이었습니다. 키워드로 센 값이라 다른 표현으로 말한 답변은 빠졌을 수 있습니다.",
          },
        },
      ],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["가전 반입", "가전 반입 계산기", "문 통과 계산기", "현관문 폭", "복도 폭", "방문 폭", "GenRank", "GenRank API"],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: SITE_NAME,
    images: [{ url: `${SITE_URL}/og-door-check.png`, width: 1200, height: 630, alt: SITE_NAME }],
  },
  robots: { index: true, follow: true },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE_URL}/og-door-check.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1557d6",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=Gothic+A1:wght@400;600;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full antialiased">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }} />
      </body>
    </html>
  );
}
