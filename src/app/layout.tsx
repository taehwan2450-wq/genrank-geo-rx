import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 1위 탈환 처방전 | GenRank GEO Action Plan",
  description:
    "업종과 브랜드만 입력하면 6개 AI(ChatGPT, 네이버 AI 브리핑, 네이버 AI탭, Claude, Gemini, 구글 AI 개요)의 사각지대, 실제 AI 인용 출처, 오늘 바로 쓰는 1위 탈환 처방전과 복붙 템플릿을 만들어 주는 GENRank 기반 GEO 진단 웹앱. 출처: GenRank.com",
  keywords: ["GenRank", "GEO", "Generative Engine Optimization", "AI 검색 최적화", "AI 추천 순위", "AI 인용", "ChatGPT", "네이버 AI 브리핑"],
  openGraph: {
    title: "AI 1위 탈환 처방전 | GEO Action Plan",
    description:
      "6개 AI 사각지대 진단 · 실제 AI 인용 출처 X-Ray · 오늘 바로 쓰는 1위 탈환 처방전 & 복붙 템플릿. 데이터 출처: GenRank.com",
    type: "website",
    locale: "ko_KR",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "AI 1위 탈환 처방전 — GenRank GEO Action Plan" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI 1위 탈환 처방전 | GEO Action Plan",
    description: "6개 AI 사각지대 진단 · 실제 AI 인용 출처 X-Ray · 1위 탈환 처방전. 데이터 출처: GenRank.com",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
