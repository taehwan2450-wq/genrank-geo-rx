import type { Metadata } from "next";
import { RoomExperience } from "@/components/RoomExperience";
import { SpecSourceTable } from "@/components/SpecSourceTable";
import { SITE_URL, WORK_NAME } from "@/lib/catalog-specs";

const TITLE = "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기 | GenRank 2027";
const OG_IMAGE = `${SITE_URL}/og-v13.png`;
const OG_ALT = "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기";
const DESCRIPTION =
  "AI가 추천한 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV를 내 원룸 실제 치수(가로×세로 cm)와 현관문 위치·여는 방향에 놓아 보고 문 열림 90° 간섭, 60cm 통로, 창문·콘센트 가림을 10초 만에 2D 도면으로 판정합니다. GenRank API v2 실시간 연동(2026-52주)으로 AI 추천 순위·전주 변동·AI 6곳 모델별 언급 편차와 원룸 공간 적합성의 역설을 계산합니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description:
      "결제 직전 밤, AI가 추천한 가전·가구를 내 원룸 치수에 놓아 보고 문 열림 90°·60cm 통로·창문 가림을 10초 만에 판정합니다. GenRank API v2 순위·전주 변동·AI 6곳 언급 편차로 원룸 적합성 역설까지.",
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
          <p className="mt-1.5 max-w-4xl break-keep text-[12.5px] leading-relaxed text-[#3A3A36] sm:text-[13.5px]">
            <strong>GenRank 데이터 발굴 — “AI 추천 순위와 공간 적합성의 역설”.</strong> GenRank API v2 응답의 <strong>순위·점수·전주 순위(previous_rank)·카테고리 1위 격차·AI 6곳 모델별 언급 수(matrix 최근 4주)</strong>만으로
            이 서비스가 아니면 알 수 없는 사실을 계산합니다. 예: ① AI가 가장 먼저 추천하지만 이 원룸에서는 현관문 90° 열림·전면 여유 부족으로 막히는 모델과 부족 cm
            ② 같은 카테고리에서 이 방에 <strong>통과</strong>하는 대체 모델을 1클릭으로 교체(<strong>대체 모델로 바꾸기</strong>) ③ 카테고리 1위와 내 배치 항목의 점수 격차
            ④ 최근 1주(전주→이번 주) 가장 많이 오르고 내린 가전 ⑤ 같은 모델을 두고도 AI 6곳이 언급한 횟수 편차(예: Claude Haiku 5.5 8/32회 vs Naver AI Briefing 0/32회)
            ⑥ 5평·6평·7.5평 프리셋마다 AI 추천 16개 중 실제로 통과하는 모델 비율. 모든 수치는 첫 HTML(SSR)에 실측값으로 들어가고, 도면에서 물건을 옮길 때마다 실시간으로 다시 계산됩니다.
          </p>
          <p className="mt-1.5 max-w-4xl break-keep text-[12px] leading-relaxed text-[#6B6A63]">
            판정 직후 ① 판정 도면·치수선까지 담긴 도면 PNG ② 방·문·물건 배치를 그대로 담은 공유 링크 ③ 판매자·방문 문의용 실측 체크리스트 ④ 이사 전 D-7·매주 월요일 .ics 리마인더(30분 전 알림)를 바로 저장·전송할 수 있습니다.
            <strong> 재방문 루프</strong>: “이 방 기억하기” 1클릭으로 내 방 크기와 현재 측정 주차를 저장하면, 다음 주 새 GenRank 측정 때 <strong>저장한 방 · 지난 방문 대비 배치 가전 AI 순위 변동 N건</strong> 배지로 자동 비교합니다.
            방 크기 프리셋 5평 원룸(300×480cm) · 6평 원룸(340×520cm) · 7.5평 투룸형(400×550cm)과 카테고리별·항목별 페이지도 각각 주소를 가집니다.
            데이터 출처는 GenRank.com(2026-52주 주간 순위)이며, 화면 곳곳에 <strong>출처: GenRank.com</strong> 과 항목별 원문 링크를 표시합니다.
          </p>
        </div>
      </section>

      <section id="spec-source-table" data-testid="spec-source-table" className="mx-auto max-w-[1500px] px-3 pb-10 sm:px-5" aria-label="치수 출처 표">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <SpecSourceTable />
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-3 pb-16 sm:px-5" aria-label="실제 화면 캡처">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">실제 화면 캡처 — 모바일 390×844 3장(초기 · 간섭 발생 · 대체 모델 제안) · 데스크톱 1280×800 2장</h2>
          <p className="mt-1 break-keep font-mono text-[10.5px] leading-snug text-[#6B6A63]">
            출처: GenRank.com · Playwright로 실제 배포본을 캡처했습니다. ① 모바일 390×844 첫 화면: 제목+출처: GenRank.com+핵심 발견 1줄+2D 도면+판정 도장(통과: 입주 가능, 최소 통로 90cm, 점유율 20.2%)이 한 화면에 들어오고 가로 스크롤 0입니다.
            ② 모바일 간섭 발생: 매트리스를 현관문 90° 열림 부채꼴 위로 끌었을 때(불가: 간섭 발생 · 적색 해칭 · 발견 1줄 “배치 여유 −cm”). ③ 모바일 대체 모델 제안: 공기청정기를 문 앞에 놓아 막히면 같은 카테고리에서 이 방에 통과하는 LG 퓨리케어(#12 → #10, 전주 대비 +3계단)를 1클릭 교체 버튼으로 제안.
            ④ 데스크톱 1280×800 첫 화면(좌: 방 설정·우: GenRank AI 추천 팔레트·중앙: 도면·하단: 데이터 발굴 카드). ⑤ 데스크톱 1280×800 대체 모델 제안 상태.
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img
                src="/screenshots/v132-mobile-first.png"
                alt="모바일 390×844 첫 화면 — 제목·출처: GenRank.com·핵심 발견 1줄·도면 300×480cm·판정 도장 통과: 입주 가능·최소 통로 90cm, 가로 스크롤 0"
                width={390}
                height={844}
                className="mx-auto h-auto w-full max-w-[230px] border border-[#181A1B]/15"
              />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">모바일 390×844 · 초기(통과)</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img
                src="/screenshots/v132-mobile-interference.png"
                alt="모바일 390×844 간섭 발생 — 매트리스가 현관문 90° 열림 부채꼴과 겹쳐 불가: 간섭 발생 도장·적색 해칭, 핵심 발견 1줄에 배치 여유 −cm 표시"
                width={390}
                height={844}
                className="mx-auto h-auto w-full max-w-[230px] border border-[#181A1B]/15"
              />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">모바일 390×844 · 간섭 발생(불가)</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img
                src="/screenshots/v132-mobile-alternative.png"
                alt="모바일 390×844 대체 모델 제안 — 문 앞에서 막힌 공기청정기를 같은 카테고리 GenRank #10 LG 퓨리케어(전주 대비 +3계단)로 1클릭 교체하는 버튼과 데이터 발굴 카드"
                width={390}
                height={844}
                className="mx-auto h-auto w-full max-w-[230px] border border-[#181A1B]/15"
              />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">모바일 390×844 · 대체 모델 제안</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img
                src="/screenshots/v132-desktop-first.png"
                alt="데스크톱 1280×800 첫 화면 — 제도 도면 2D 평면도, GenRank AI 추천 팔레트, 데이터 발굴 카드(1위 격차·전주 변동·AI 6곳 언급 편차·16개 중 통과 비율), 통과: 입주 가능"
                width={1280}
                height={800}
                className="h-auto w-full border border-[#181A1B]/15"
              />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">데스크톱 1280×800 · 초기(통과)</figcaption>
            </figure>
            <figure className="border border-[#181A1B]/20 bg-[#FFFDF8] p-1.5">
              <img
                src="/screenshots/v132-desktop-alternative.png"
                alt="데스크톱 1280×800 대체 모델 제안 — 현관문 간섭으로 불가가 된 공기청정기 대신 같은 카테고리 GenRank #10 LG 퓨리케어를 1클릭으로 교체 제안하는 데이터 발굴 카드"
                width={1280}
                height={800}
                className="h-auto w-full border border-[#181A1B]/15"
              />
              <figcaption className="mt-1 font-mono text-[10px] text-[#3A3A36]">데스크톱 1280×800 · 대체 모델 제안</figcaption>
            </figure>
          </div>
        </div>
      </section>
    </div>
  );
}
