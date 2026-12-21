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
      alternateName: "AI 인용 블라인드 퀴즈 & 2026-52주 실측 역설 탐지기",
      inLanguage: "ko-KR",
      description:
        "2026-52주 GenRank 실측 데이터로 AI가 실제로 인용한 문장을 맞히는 일일 블라인드 문장 게임·도전장과 무주공산·외부 인용 편중·채널 불일치 역설 탐지기를 첫 화면에서 바로 제공하는 스튜디오. 정답을 고르면 내 감별 점수 카드와 친구에게 보낼 고정 도전장 주소(/play/…)가 열리고, 지도 검색·재측정 .ics 일정으로 이어지며, 내 초안·홈페이지 URL을 채점해 JSON-LD·원고 패치와 1문장 쟁탈 실험실을 돌린다.",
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
      about: ["Generative Engine Optimization", "AI 인용 최적화", "AI 인용 블라인드 퀴즈", "실측 역설 탐지기", "JSON-LD", "FAQPage", "GenRank API"],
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
            text: "첫 화면에서 2026-52주 GenRank 실측 AI 답변 발췌로 AI가 실제로 인용한 문장을 맞히는 블라인드 퀴즈를 바로 풀고, 업종을 바꾸며 무주공산(Zero-Mention Gap)·공식 사이트 실종(External Citation Skew)·채널 불일치(Channel Split) 역설 3가지를 분자/분모와 GenRank 원문 링크로 확인합니다. 이어서 업종·가게명·초안(선택: 홈페이지 URL)을 넣으면 AI 인용 적합도를 100점으로 채점하고 1문장 쟁탈 실험실에서 문장 블록을 켜고 끄며 점수·질문 커버를 다시 계산하며, JSON-LD(FAQPage+LocalBusiness/Service)와 네이버 블로그·티스토리용 구조화 원고 패치를 생성합니다.",
          },
        },
        {
          "@type": "Question",
          name: "실측 역설 탐지기는 어떤 데이터를 교차하나요?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "GenRank API v2의 rankings·matrix·entities/{id}/overview·questions/{slug}/results·citations 응답을 교차 연산합니다. 모든 역설 카드에 분자/분모, 측정 주차(2026-52주), 그 수치가 나온 GenRank.com 페이지 직접 링크를 붙입니다.",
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
  title: "GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 & 도전장 | GenRank",
  description:
    "2026-52주 GenRank 실측 AI 답변으로 AI가 실제로 인용한 문장을 맞히는 일일 3지선다 문장 게임. 풀면 내 감별 점수 카드·친구 도전장·지도·재측정 .ics와 실측 역설 3종이 열립니다. 출처: GenRank.com",
  keywords: [
    "GenRank",
    "GEO",
    "Generative Engine Optimization",
    "AI 인용 최적화",
    "AI 인용 블라인드 퀴즈",
    "일일 AI 인용 문장 게임",
    "AI 인용 감별 도전장",
    "실측 역설 탐지기",
    "AI 검색 최적화",
    "JSON-LD",
    "FAQPage",
    "AI 인용 패치",
    "ChatGPT",
    "네이버 AI 브리핑",
  ],
  openGraph: {
    title: "AI가 실제로 인용한 문장, 맞혀 보세요 — GEO Patch Studio",
    description:
      "2026-52주 GenRank 실측 AI 답변 발췌로 바로 푸는 일일 블라인드 문장 게임. 정답을 고르면 내 점수 카드와 친구에게 보낼 도전장이 열립니다. 출처: GenRank.com",
    type: "website",
    locale: "ko_KR",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 & 도전장" }],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
  twitter: {
    card: "summary_large_image",
    title: "AI가 실제로 인용한 문장, 맞혀 보세요 — GEO Patch Studio",
    description: "일일 AI 인용 블라인드 문장 게임 & 도전장 · 무주공산·외부 인용 편중·채널 불일치 실측 역설 탐지기 · 1문장 쟁탈전 · JSON-LD·원고 패치. 출처: GenRank.com",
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
