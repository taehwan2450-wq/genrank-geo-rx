import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/og";

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "GEO Patch Studio",
      alternateName: "내 글·홈페이지 AI 인용 패치 스튜디오",
      inLanguage: "ko-KR",
      description:
        "매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 월요일 아침 3분 만에 진단하고 JSON-LD·원고 패치를 바로 적용하는 소상공인·에디터용 스튜디오. 초안을 넣으면 1위 경쟁사의 인용 출처와 1위가 비어 있는 질문을 1:1로 대조하고, 문장 블록을 켜고 끄며 인용 자리가 바뀌는 과정을 AI 인용 쟁탈 실험실에서 바로 확인한다.",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "GEO Patch Studio",
      url: `${SITE_URL}/`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "ko-KR",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
      author: { "@type": "Organization", name: "TP스튜디오 (GenRank 공모전 개발 트랙 0197)" },
      about: ["Generative Engine Optimization", "AI 인용 최적화", "JSON-LD", "FAQPage", "GenRank API"],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "GEO Patch Studio는 무엇을 하나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 월요일 아침 3분 만에 진단하고 JSON-LD·원고 패치를 바로 적용하는 소상공인·에디터용 스튜디오입니다. 업종·가게명·초안(선택: 홈페이지 URL)을 넣으면 GenRank.com 공개 API v2의 실제 AI 질문·인용 출처·인용 도메인에 대조해 AI 인용 적합도를 100점으로 채점하고, AI 인용 쟁탈 실험실에서 1위 경쟁사의 인용 출처·비어 있는 질문, 실제 AI 답변 6개의 인용 도메인을 보며 문장 블록을 켜고 끄어 인용 자리가 바뀌는 과정을 바로 계산합니다. JSON-LD(FAQPage+LocalBusiness/Service)와 네이버 블로그·티스토리용 구조화 원고 패치도 함께 생성합니다.",
          },
        },
        {
          "@type": "Question",
          name: "내 홈페이지 URL은 어떻게 쓰나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "URL을 넣으면 서버가 해당 페이지 HTML을 8초 제한으로 직접 크롤해 title·meta description·og:image·viewport·JSON-LD·FAQ·h1·img alt·본문 분량을 검사하고, AI가 인용한 출처 도메인에 내 도메인이 있는지·GenRank 활성 질문을 내 페이지가 답하고 있는지·AI 최다 인용 유형과 구조가 맞는지 대조합니다.",
          },
        },
        {
          "@type": "Question",
          name: "데이터는 어디서 오나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank.com 공개 API v2(한국어 인덱스)의 categories·questions·citations·rankings·matrix·graph 응답을 사용하며, 화면과 README에 측정 주차와 출처: GenRank.com을 표시합니다.",
          },
        },
        {
          "@type": "Question",
          name: "진단 기록은 어디에 저장되나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "진단 기록은 사용자의 브라우저 localStorage(geopatch:history:v1)에만 저장되며 서버로 보내지 않습니다. 새 GenRank 측정 주차가 관측되면 첫 화면에서 다시 채점하도록 알려 주고, 발행 체크리스트(.md)와 다음 주 재검사 일정(.ics)을 내려받을 수 있습니다.",
          },
        },
      ],
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://genrank-geo-rx.vercel.app"),
  title: "GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오 | GenRank",
  description:
    "매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 월요일 아침 3분 만에 진단하고 JSON-LD·원고 패치를 바로 적용하는 소상공인·에디터용 스튜디오. 1위 경쟁사 인용 출처·비어 있는 질문을 1:1로 대조하는 AI 인용 쟁탈 실험실. 출처: GenRank.com",
  keywords: [
    "GenRank",
    "GEO",
    "Generative Engine Optimization",
    "AI 인용 최적화",
    "AI 검색 최적화",
    "JSON-LD",
    "FAQPage",
    "AI 인용 패치",
    "ChatGPT",
    "네이버 AI 브리핑",
  ],
  openGraph: {
    title: "GEO Patch Studio — 이 초안, AI가 인용할까?",
    description:
      "발행 직전 초안을 실제 AI 질문·인용 출처로 채점하고, 1위 경쟁사 인용 출처·빈 질문을 1:1로 대조하는 AI 인용 쟁탈 실험실과 JSON-LD·원고 패치를 제공. GenRank 측정 주차 표기 · 데이터 출처: GenRank.com",
    type: "website",
    locale: "ko_KR",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오" }],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  twitter: {
    card: "summary_large_image",
    title: "GEO Patch Studio — 이 초안, AI가 인용할까?",
    description: "초안 AI 인용 적합도 채점 · 누락 질문 갭 · JSON-LD·원고 패치 · 전/후 커버리지 시뮬레이션. 출처: GenRank.com",
    images: ["/og.png"],
  },
};

/**
 * 모바일(390×844) 반응형 기준 설정.
 * - width=device-width, initialScale=1: 휴대폰 화면 폭에 맞춰 확대 없이 렌더
 * - themeColor: 새 종이·잉크 디자인의 먹색(#1c1917) 상태바
 * - colorScheme: light (따뜻한 미색 종이 배경 고정)
 * 레이아웃은 Tailwind 반응형 브레이크포인트(sm 640 · md 768 · lg 1024)로 조정한다.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c1917",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col antialiased">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }} />
      </body>
    </html>
  );
}
