import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_NAME, SITE_URL, WORK_NAME } from "@/lib/catalog-specs";

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: WORK_NAME,
      alternateName: SITE_NAME,
      inLanguage: "ko-KR",
      description:
        "AI가 추천한 가전·가구를 내 원룸 실제 치수(가로×세로 cm)와 현관문 위치·여는 방향에 놓아 보고 문 열림 90° 간섭, 60cm 통로, 창문·콘센트 가림을 2D 도면으로 판정하는 도구.",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기",
      url: `${SITE_URL}/`,
      applicationCategory: "DesignApplication",
      operatingSystem: "Web",
      inLanguage: "ko-KR",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
      author: { "@type": "Organization", name: "TP스튜디오 (GenRank 공모전 개발 트랙 0197)" },
      about: ["GenRank API v2", "원룸 평면도", "가전·가구 배치", "문 열림 간섭", "통로 폭", "이사·자취"],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "내 원룸에 진짜 들어가는지는 어떻게 판정하나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank.com 답변 원문 3,496편 실측 결과 AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm/mm 수치를 적지 않았습니다. 방 가로×세로(cm), 현관문 위치·여는 방향(안쪽/바깥쪽·경첩), 창문·콘센트 위치를 설정하고 AI 추천 가전·가구를 도면에 끌어 놓으면 ① 물체-물체 겹침 ② 현관문 90° 열림 부채꼴 간섭 ③ 현관에서 방 중앙까지 60cm 통로(BFS 여유 폭) ④ 창문 앞 30cm·콘센트 가림 ⑤ 냉장고 문 열림·로봇청소기 도크 전면 60cm·배면 방열 5cm 여유를 실시간 계산해 '통과: 입주 가능 / 주의: 통로 좁음 / 불가: 간섭 발생' 세 가지 도장으로 판정합니다.",
          },
        },
        {
          "@type": "Question",
          name: "추천 가전·가구 목록과 순위는 어디서 오나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank API v2의 한국어 주간 순위(GET /categories/{key}/rankings?language=ko)를 서버에서 실시간 호출해 대형 가전·공기청정·청소기·가구·매트리스·TV·소형 주방가전·커피머신 8개 카테고리의 실제 AI 추천 항목 16개를 팔레트로 씁니다. 응답은 TTL 캐시하고 새 측정 주차가 오면 자동 갱신하며, 실패 시 실측 스냅샷으로 폴백하고 화면에 상태를 표시합니다.",
          },
        },
        {
          "@type": "Question",
          name: "제품 치수는 믿을 수 있나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "각 항목 카드에 제조사 공식 스펙 기반 대표 규격(가로×깊이×높이 cm)과 출처를 표기합니다. 모델·사이즈별로 다를 수 있어 도면에서 cm 단위로 직접 수정할 수 있으며, 구매 전 실측 체크리스트와 .ics 리마인더를 제공합니다.",
          },
        },
        {
          "@type": "Question",
          name: "만든 도면을 다른 사람에게 보내거나 저장할 수 있나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "도면 PNG 저장, 방·문·물건 배치 전체를 담은 공유 링크 복사(주소에 치수·문·물건이 압축되어 그대로 복원), 구매 전 실측 체크리스트 복사, 이사·배송일 실측 리마인더(.ics, 30분 전 알림)를 판정 직후 바로 실행할 수 있습니다.",
          },
        },
      ],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기 | GenRank 2027",
  description:
    "AI가 '원룸·소형'이라 말한 답변 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다(GenRank.com 답변 원문 3,496편 실측). AI 추천 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV를 내 원룸 실제 치수와 현관문 위치·여는 방향에 놓아 문 열림 90° 간섭, 60cm 통로, 창문·콘센트 가림을 10초 만에 2D 도면으로 판정합니다.",
  keywords: [
    "원룸 가전 배치",
    "원룸 도면",
    "AI 추천 가전",
    "문 열림 간섭",
    "통로 폭 60cm",
    "자취 이사 체크리스트",
    "GenRank",
    "GenRank API",
    "2D 평면도",
    "가전·가구 실측",
  ],
  openGraph: {
    title: "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기",
    description: "AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다 — GenRank.com 답변 원문 3,496편 실측. 내 원룸 치수에 놓아 문 열림 90°·60cm 통로를 2D 도면으로 판정.",
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "내 원룸에 진짜 들어가?",
    images: [
      {
        url: `${SITE_URL}/og-v14.png`,
        width: 1200,
        height: 630,
        alt: "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기",
      },
    ],
  },
  robots: { index: true, follow: true },
  twitter: {
    card: "summary_large_image",
    title: "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기",
    description: "AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다. 내 원룸 치수에 놓아 문 열림 90°·60cm 통로를 2D 도면으로 판정.",
    images: [`${SITE_URL}/og-v14.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#141413",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full antialiased">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }} />
      </body>
    </html>
  );
}
