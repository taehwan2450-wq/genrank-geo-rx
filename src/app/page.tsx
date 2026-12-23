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
            데이터 출처는 GenRank.com(2026-52주 주간 순위)이며, 화면 곳곳에 <strong>출처: GenRank.com</strong> 과 항목별 원문 링크를 표시합니다.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-3 pb-16 sm:px-5" aria-label="실제 화면 캡처">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">실제 화면 캡처 — 모바일 390×844 · 데스크톱 1440×900</h2>
          <p className="mt-1 break-keep font-mono text-[10.5px] text-[#6B6A63]">
            출처: GenRank.com · Playwright로 실제 배포본을 캡처했습니다. 왼쪽부터 기본 배치(통과: 입주 가능 · 최소 통로 90cm)와 현관문 90° 열림 부채꼴에 매트리스를 끌었을 때(불가: 간섭 발생 · 적색 해칭).
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img src="/screenshots/v13-mobile-first.png" alt="모바일 390×844 첫 화면 — 원룸 평면도 300×480cm, 통과: 입주 가능, 최소 통로 90cm" width={390} height={844} className="mx-auto h-auto w-full max-w-[230px] border border-[#181A1B]/15" />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">모바일 390×844 · 기본(통과)</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img src="/screenshots/v13-mobile-interference.png" alt="모바일 390×844 간섭 상태 — 매트리스가 현관문 열림 부채꼴과 겹쳐 불가: 간섭 발생" width={390} height={844} className="mx-auto h-auto w-full max-w-[230px] border border-[#181A1B]/15" />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">모바일 390×844 · 문 열림 간섭(불가)</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img src="/screenshots/v13-desktop-first.png" alt="데스크톱 1440×900 첫 화면 — 제도 도면 평면도와 GenRank AI 추천 팔레트, 통과: 입주 가능" width={1440} height={900} className="h-auto w-full border border-[#181A1B]/15" />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">데스크톱 1440×900 · 기본(통과)</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img src="/screenshots/v13-desktop-interference.png" alt="데스크톱 1440×900 간섭 상태 — 적색 해칭된 매트리스와 불가: 간섭 발생 도장" width={1440} height={900} className="h-auto w-full border border-[#181A1B]/15" />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">데스크톱 1440×900 · 간섭(불가)</figcaption>
            </figure>
          </div>
        </div>
      </section>
    </div>
  );
}
