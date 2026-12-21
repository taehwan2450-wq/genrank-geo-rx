import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://genrank-geo-rx.vercel.app"),
  title: "GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오 | GenRank",
  description:
    "홈페이지·블로그 글을 발행하기 직전, 소상공인·웹제작자·마케터가 여는 AI 인용 패치 스튜디오. 업종과 초안을 붙여넣으면 GenRank.com의 실제 AI 질문·실제 인용 출처와 대조해 AI 인용 적합도를 채점하고, 홈페이지 <head>용 JSON-LD(FAQPage + LocalBusiness/Service)와 네이버 블로그·티스토리용 Before→After 구조화 원고 패치, 패치 전/후 예상 AI 인용 커버리지 시뮬레이션을 생성합니다. GenRank 측정 주차 표기 · 출처: GenRank.com",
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
      "발행 직전 초안을 실제 AI 질문·인용 출처로 채점하고 JSON-LD·원고 패치를 즉시 생성. GenRank 측정 주차 표기 · 데이터 출처: GenRank.com",
    type: "website",
    locale: "ko_KR",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오" }],
  },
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
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
