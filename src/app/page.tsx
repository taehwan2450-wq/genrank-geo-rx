import type { Metadata } from "next";
import { DataAudit } from "@/components/DataAudit";
import { RoomExperience } from "@/components/RoomExperience";
import { SpecSourceTable } from "@/components/SpecSourceTable";
import { getSnapshotCatalog } from "@/lib/catalog";
import { AUDIT, AUDIT_SOURCE_LINE } from "@/lib/answer-audit";
import { SITE_URL, WORK_NAME } from "@/lib/catalog-specs";

const TITLE = "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기 | GenRank 2027";
const OG_IMAGE = `${SITE_URL}/og-v14.png`;
const OG_ALT = "내 원룸에 진짜 들어가? — AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다. 2D 도면 간섭 판정기";
const DESCRIPTION =
  "AI가 '원룸·소형'이라 말한 답변 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다(GenRank.com 답변 원문 3,496편 실측). AI가 추천한 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV를 내 원룸 실제 치수와 현관문 위치·여는 방향에 놓아 보고 문 열림 90° 간섭·60cm 통로·창문·콘센트 가림을 2D 도면으로 10초 만에 판정합니다.";

const SHOTS: { src: string; alt: string; caption: string; w: number; h: number; wide?: boolean }[] = [
  {
    src: "/screenshots/v14-mobile-first.png",
    alt: "모바일 390×844 첫 화면 — 제목 ‘내 원룸에 진짜 들어가?’·부제 ‘AI가 원룸·소형이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다’·2D 도면(통과: 입주 가능 도장)·물건 놓기/교체·실측 복사·PNG 3버튼·출처: GenRank.com 한 줄",
    caption: "모바일 390×844 · 첫 화면(통과)",
    w: 390,
    h: 844,
  },
  {
    src: "/screenshots/v14-mobile-interference.png",
    alt: "모바일 390×844 간섭 발생 — 매트리스를 현관문 90° 열림 부채꼴 위로 끌었을 때 적색 해칭·불가: 간섭 발생 도장·최소 통로 0cm",
    caption: "모바일 390×844 · 간섭 발생(불가)",
    w: 390,
    h: 844,
  },
  {
    src: "/screenshots/v14-mobile-data-audit.png",
    alt: "모바일 390×844 데이터 실측 섹션 — 3,496편 중 원룸·소형 답변 1,200편 중 896편(74.7%) cm 수치 0, 항목별 편수 표, genrank.com/ko-kr/q 링크, 인용 원문 3건",
    caption: "모바일 390×844 · 데이터 실측",
    w: 390,
    h: 844,
  },
  {
    src: "/screenshots/v14-desktop-first.png",
    alt: "데스크톱 1280×800 첫 화면 — 왼쪽 2D SVG 도면(300×480cm, 통과: 입주 가능), 오른쪽 판정 바(최소 통로 90cm·점유율 20.2%·놓은 물건 3개)와 물건 놓기/교체·실측 복사·PNG 버튼, 출처: GenRank.com",
    caption: "데스크톱 1280×800 · 첫 화면(통과)",
    w: 1280,
    h: 800,
    wide: true,
  },
  {
    src: "/screenshots/v14-desktop-interference.png",
    alt: "데스크톱 1280×800 간섭 발생 — 매트리스가 현관문 90° 열림 부채꼴과 겹쳐 불가: 간섭 발생, 물건 놓기/교체 버튼에 대안 배지, 팔레트의 1클릭 대체 모델 제안",
    caption: "데스크톱 1280×800 · 간섭 발생(불가)",
    w: 1280,
    h: 800,
    wide: true,
  },
  {
    src: "/screenshots/v14-desktop-data-audit.png",
    alt: "데스크톱 1280×800 데이터 실측 섹션 — AI 답변 원문 3,496편 집계 표, 설치 공간 키워드 8종, 질문 스포트라이트 18편 중 수치 0, 인용 원문 3건과 genrank.com/ko-kr/q/slug 링크, 모델별 누락률 표",
    caption: "데스크톱 1280×800 · 데이터 실측",
    w: 1280,
    h: 800,
    wide: true,
  },
];

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITLE,
    description: "AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다 — GenRank.com 답변 원문 3,496편 실측. AI 추천 가전·가구를 내 원룸 치수에 놓아 문 열림 90°·60cm 통로·창문 가림을 10초 만에 2D 도면으로 판정.",
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: "내 원룸에 진짜 들어가?",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다. 내 원룸 치수에 놓아 문 열림 90°·60cm 통로를 2D 도면으로 판정.",
    images: [OG_IMAGE],
  },
};

export default function Home() {
  const catalog = getSnapshotCatalog();
  return (
    <div className="bg-[#F7F5EF]">
      <RoomExperience />

      {/* ══════════ 캡처 스트립 (홈 HTML 상단 근처) + 디자인 원칙 + docs/phone.md ══════════ */}
      <section
        id="captures"
        data-testid="capture-strip"
        aria-label="실제 화면 캡처"
        className="mx-auto w-full max-w-[1080px] scroll-mt-12 px-3 pb-8 sm:px-5"
      >
        <div className="border-2 border-[#141413] bg-[#FBF9F3]">
          <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-[#141413]/25 bg-[#141413] px-2.5 py-1.5 text-[#F7F5EF]">
            <h2 className="text-[15px] font-black tracking-tight sm:text-[17px]">실제 화면 캡처 — 실배포 6장 (모바일 390×844 · 데스크톱 1280×800)</h2>
            <span className="font-mono text-[10px] text-[#C9C6BC]">Playwright 실배포 캡처 · 출처: GenRank.com</span>
          </header>
          <div className="px-2.5 pb-3 pt-2.5 sm:px-3.5">
            <p className="max-w-4xl break-keep text-[12px] leading-relaxed text-[#2A2A27] sm:text-[13px]">
              <strong>디자인 원칙 — 건축 도면 / 제도지 스타일.</strong> 종이색 <code className="font-mono text-[11px]">#F7F5EF</code> · 먹색{" "}
              <code className="font-mono text-[11px]">#141413</code> · 판정 액센트 청록 <code className="font-mono text-[11px]">#0F766E</code> / 적색{" "}
              <code className="font-mono text-[11px]">#B91C1C</code>만 씁니다. 카드 그림자·그라데이션·유리 효과·이모지 아이콘은 0개. 첫 화면(Above the fold)에는 제목·부제 한 줄, 2D SVG 도면,
              1클릭 버튼 3개(<strong>물건 놓기/교체 · 실측 복사 · PNG</strong>), 작은 출처 한 줄만 남겼고 데이터 실측·치수 출처 표·저장·알림은 아래 섹션으로 분리했습니다.
              <strong> 6개 화면 폭(320 / 360 / 390 / 414 / 768 / 1280px) 가로 오버플로 0 실측 기록</strong>은{" "}
              <a href="https://github.com/taehwan2450-wq/genrank-geo-rx/blob/main/docs/phone.md" target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F766E] underline underline-offset-2">
                docs/phone.md
              </a>{" "}
              에 있습니다.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {SHOTS.map((s) => (
                <figure key={s.src} className={`border border-[#141413]/25 bg-[#FFFDF8] p-1.5 ${s.wide ? "sm:col-span-3 lg:col-span-3" : "lg:col-span-2"}`}>
                  <a href={s.src} target="_blank" rel="noopener noreferrer">
                    <img
                      src={s.src}
                      alt={s.alt}
                      width={s.w}
                      height={s.h}
                      loading="lazy"
                      className="h-auto w-full border border-[#141413]/15"
                    />
                  </a>
                  <figcaption className="mt-1 break-keep font-mono text-[9.5px] leading-snug text-[#2A2A27]">{s.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ [데이터 실측] ══════════ */}
      <DataAudit />

      {/* ══════════ [치수 출처 표] ══════════ */}
      <section id="spec-source-table" data-testid="spec-source-table" aria-label="치수 출처 표" className="mx-auto w-full max-w-[1080px] scroll-mt-12 px-3 pb-8 sm:px-5">
        <div className="border-2 border-[#141413] bg-[#FBF9F3] px-2.5 pb-3 pt-2.5 sm:px-3.5">
          <SpecSourceTable />
        </div>
      </section>

      {/* ══════════ 서비스 소개 (간결) ══════════ */}
      <section className="mx-auto w-full max-w-[1080px] px-3 pb-8 sm:px-5" aria-label="서비스 소개">
        <div className="border border-[#141413]/25 bg-[#FBF9F3] p-2.5 sm:p-3.5">
          <h2 className="text-[15px] font-black tracking-tight sm:text-[17px]">{WORK_NAME} — 왜 순위표가 아니라 도면인가</h2>
          <p className="mt-1.5 max-w-4xl break-keep text-[12px] leading-relaxed text-[#2A2A27] sm:text-[13px]">
            AI에게 &ldquo;원룸 냉장고 추천해 줘&rdquo;라고 물으면 브랜드와 모델명이 쏟아집니다. 정작 결제 직전 밤에 무서운 건 그게 아닙니다.{" "}
            <strong>현관문 90cm를 들어가나, 문을 열면 벽에 부딪히나, 침대를 놓으면 통로가 60cm도 안 남나.</strong> 이 판정기는 GenRank API v2의 실제 AI 추천 항목 16개를{" "}
            <strong>내 방 가로×세로 cm·현관문 위치·여는 방향·창문·콘센트</strong> 위에 놓아 보고, 물체 겹침 · 현관문 90° 열림 부채꼴 간섭 · 현관→방 중앙 최소 통로 폭(BFS) · 창문 앞 30cm/콘센트 가림 ·
            냉장고 문 열림 55cm · 세탁기 도어 58cm · 로봇청소기 도크 전면 60cm · 배면 방열 5cm를 실시간 기하 계산으로 판정합니다.
          </p>
          <p className="mt-1.5 max-w-4xl break-keep text-[12px] leading-relaxed text-[#2A2A27] sm:text-[13px]">
            <strong>이 도면이 필요한 이유 — GenRank.com 답변 원문 실측.</strong> GenRank API v2로 받은 한국어 AI 답변 {AUDIT.meta.answersOk.toLocaleString("en-US")}편({AUDIT.meta.questions}개 질문 · {AUDIT.meta.periodStart}~{AUDIT.meta.periodEnd.slice(5)})을 전수 집계한 결과, AI는 &apos;원룸·소형&apos;이라고 말한 답변{" "}
            {AUDIT.headline.small.toLocaleString("en-US")}편 중 <strong>{AUDIT.headline.smallNoUnit.toLocaleString("en-US")}편({AUDIT.headline.smallNoUnitPct}%)</strong>에 cm/mm 수치를 단 1개도 적지 않았고, 문 열림·도어 반경은{" "}
            {AUDIT.spaceKeywords.find((k) => k.label === "문 열림·도어 반경")?.count}편({AUDIT.spaceKeywords.find((k) => k.label === "문 열림·도어 반경")?.pct}%), 전면 여유는{" "}
            {AUDIT.spaceKeywords.find((k) => k.label === "전면 여유")?.count}편({AUDIT.spaceKeywords.find((k) => k.label === "전면 여유")?.pct}%)뿐이었습니다. 그래서 숫자를 도면 위에서 직접 재 보게 합니다.
          </p>
          <p className="mt-1.5 max-w-4xl break-keep font-mono text-[10px] leading-relaxed text-[#5F5E58]">
            판정 직후 도면 PNG · 공유 링크 · 실측 체크리스트 · 이사 전 D-7 / 매주 월요일 .ics 리마인더를 바로 저장할 수 있고, 불가·주의 물건이 생기면 같은 카테고리에서 이 방에 통과하는 <strong>1클릭 대체 모델</strong>을 제안합니다.
            방 프리셋 5평(300×480cm) · 6평(340×520cm) · 7.5평 투룸형(400×550cm)과 카테고리별(/palette)·항목별(/item) 페이지도 각각 주소를 가집니다. 시연 영상:{" "}
            <a href="https://youtu.be/eWOXFRg4V-Y" target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F766E] underline underline-offset-2">
              https://youtu.be/eWOXFRg4V-Y
            </a>
          </p>
        </div>
      </section>

      {/* ══════════ 푸터 (출처: GenRank.com 리터럴 SSR) ══════════ */}
      <footer data-testid="footer-source" className="border-t-2 border-[#141413] bg-[#FBF9F3]">
        <div className="mx-auto w-full max-w-[1080px] px-3 py-3 font-mono text-[10px] leading-relaxed text-[#5F5E58] sm:px-5">
          <p data-testid="week-line">
            {catalog.weekFull} · <strong className="text-[#141413]">출처: GenRank.com</strong> · {AUDIT_SOURCE_LINE}
          </p>
          <p className="break-keep">
            AI 추천 순위·점수·전주 순위는 GenRank API v2 <code>GET /categories/{"{key}"}/rankings?language=ko&limit=50</code>, AI 모델별 언급/시도는{" "}
            <code>GET /categories/{"{key}"}/matrix?language=ko&limit=50</code> 를 서버에서만 호출해 가져옵니다(GENRANK_API_KEY는 서버 환경변수 전용 · TTL 캐시 · 실패 시 2026-52주 실측 스냅샷 폴백).
            답변 원문 집계는 <code>GET /api/v2/questions/{"{slug}"}/results?language=ko&amp;week={"<week>"}</code> 응답 {AUDIT.meta.answersOk.toLocaleString("en-US")}편을 빌드 타임에 집계한 <code>src/data/answer-audit-v14.json</code>을 그대로 씁니다. 규격은 제조사 공식 스펙 기반 대표값이며 실제 모델·사이즈 구매 전 실측이 필요합니다.
          </p>
          <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
            <span className="text-[#141413]">GenRank 카테고리:</span>
            {catalog.categories.map((c) => (
              <a key={c.key} href={c.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-cat font-bold">
                {c.name} ↗
              </a>
            ))}
          </p>
        </div>
      </footer>
    </div>
  );
}
