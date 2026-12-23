import type { Metadata } from "next";
import { RoomExperience } from "@/components/RoomExperience";
import { SITE_URL, WORK_NAME } from "@/lib/catalog-specs";

const TITLE = "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기 | GenRank 2027";
const OG_IMAGE = `${SITE_URL}/og-v13.png`;
const OG_ALT = "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기";
const DESCRIPTION =
  "AI가 추천한 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV를 내 원룸 실제 치수(가로×세로 cm)와 현관문 위치·여는 방향에 놓아 보고 문 열림 90° 간섭, 60cm 통로, 창문·콘센트 가림을 10초 만에 2D 도면으로 판정합니다. GenRank API v2 실시간 연동(2026-52주).";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description:
      "결제 직전 밤, AI가 추천한 가전·가구를 내 원룸 치수에 놓아 보고 문 열림 90°·60cm 통로·창문 가림을 10초 만에 판정합니다.",
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "내 원룸에 진짜 들어가?",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "AI 추천 가전·가구를 내 원룸 치수에 놓아 보고 문 열림 90°·60cm 통로·창문 가림을 10초 만에 판정.",
    images: [OG_IMAGE],
  },
};

export default function Home() {
  return (
    <div>
      <RoomExperience />
      <section className="mx-auto max-w-[1500px] px-3 pb-14 sm:px-5" aria-label="서비스 소개">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">{WORK_NAME} — 왜 순위표가 아니라 도면인가</h2>
          <p className="mt-1.5 max-w-4xl break-keep text-[12.5px] leading-relaxed text-[#3A3A36] sm:text-[13.5px]">
            AI에게 “원룸 냉장고 추천해 줘”라고 물으면 브랜드와 모델명이 쏟아집니다. 정작 결제 직전 밤에 무서운 건 그게 아닙니다.
            <strong> 현관문 90cm를 들어가나, 문을 열면 벽에 부딪히나, 침대를 놓으면 통로가 60cm도 안 남나.</strong> 이 판정기는 GenRank API v2의 실제 AI 추천 항목(2026-52주)
            16개를 <strong>내 방 가로×세로 cm·현관문 위치·여는 방향·창문·콘센트</strong> 위에 놓아 보고,
            물체 겹침 · 문 열림 90° 부채꼴 간섭 · 현관→방 중앙 최소 통로 폭(BFS) · 창문 앞 30cm/콘센트 가림 · 냉장고 문 열림 55cm · 세탁기 도어 58cm ·
            로봇청소기 도크 전면 60cm · 배면 방열 5cm를 실시간 기하 계산으로 판정합니다.
          </p>
          <p className="mt-1.5 max-w-4xl break-keep text-[12px] leading-relaxed text-[#6B6A63]">
            판정 직후 ① 판정 도장·치수선까지 담긴 도면 PNG ② 방·문·물건 배치를 그대로 담은 공유 링크 ③ 판매자·방문 문의용 실측 체크리스트 ④ 이사·배송일 .ics 리마인더(30분 전 알림)를 바로 저장·전송할 수 있습니다.
            방 크기 프리셋 5평 원룸(300×480cm) · 6평 원룸(340×520cm) · 7.5평 투룸형(400×550cm)과 카테고리별 항목 페이지도 각각 주소를 가집니다.
          </p>
        </div>
      </section>
    </div>
  );
}
