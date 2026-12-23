import type { Metadata } from "next";
import Link from "next/link";
import { DataAudit } from "@/components/DataAudit";
import { DirectReadAudit } from "@/components/DirectReadAudit";
import { SpecSourceTable } from "@/components/SpecSourceTable";
import { AUDIT } from "@/lib/answer-audit";
import { DOOR_DATA } from "@/lib/door-rankings";
import { CATEGORIES, SITE_URL, genrankCategoryUrl } from "@/lib/catalog-specs";

const TITLE = "데이터 실측 — AI 답변 원문 3,496편 | 기사님이 그냥 돌아갔습니다";
const DESCRIPTION =
  "GenRank.com AI 답변 원문 3,496편(185개 질문 · 2026-11-29~12-20)을 전수 집계한 분석표. AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었고, 통로·복도·현관·문 폭·반입 표현이 나온 답변은 17편뿐이었습니다. 항목별 GenRank 원문 링크 포함.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/audit" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "article",
    locale: "ko_KR",
    url: "/audit",
    siteName: "기사님이 그냥 돌아갔습니다",
    images: [{ url: `${SITE_URL}/og-door-check.png`, width: 1200, height: 630, alt: "기사님이 그냥 돌아갔습니다 — AI 답변 원문 3,496편 실측" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE_URL}/og-door-check.png`],
  },
};

export default function AuditPage() {
  const p = DOOR_DATA.passage;
  const v14Tongro = AUDIT.spaceKeywords.find((k) => k.label === "통로 폭")?.count ?? 0;
  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#141413]">
      <header className="border-b-2 border-[#141413] bg-[#141413] text-[#F7F5EF]">
        <div className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
          <Link href="/" className="text-[14px] font-black sm:text-[16px]">
            ← 기사님이 그냥 돌아갔습니다
          </Link>
          <span className="font-mono text-[10px] text-[#C9C6BC]">v14 데이터 실측 분석표 · 출처: GenRank.com</span>
        </div>
      </header>

      <main className="pb-10">
        <div className="mx-auto w-full max-w-[1080px] px-3 pt-4 sm:px-5">
          <div className="border-l-4 border-[#0F766E] bg-[#FFFDF8] px-3 py-2.5">
            <h1 className="text-[20px] font-black leading-snug sm:text-[26px]">AI 답변 원문 3,496편 실측 분석표</h1>
            <p className="mt-1 break-keep text-[12px] leading-relaxed text-[#2A2A27] sm:text-[13px]">
              이 페이지는 이전 첫 화면(v14)에 있던 분석표를 그대로 옮긴 것입니다. 모든 숫자 옆에 해당 질문·항목의{" "}
              <code className="font-mono text-[11px]">genrank.com/ko-kr/q/{"{slug}"}</code> ·{" "}
              <code className="font-mono text-[11px]">/e/{"{slug}"}</code> 원문 링크가 붙어 있습니다.
            </p>
            <p className="mt-1.5 break-keep border-t border-[#141413]/15 pt-1.5 text-[12px] leading-relaxed text-[#2A2A27] sm:text-[13px]">
              <strong>2026-12-23 원문 직접 판독:</strong> 아래 v14 설치 공간 키워드 표의 &lsquo;통로 폭&rsquo;{" "}
              {v14Tongro}편은 v14 정의(통로·동선·보행 + 폭·너비·공간·확보)에 따른 값입니다. 표현을 넓혀 다시 세면
              통로 폭 {p.widthTerms["통로 폭"]} · 복도 폭 {p.widthTerms["복도 폭"]} · 현관 폭 {p.widthTerms["현관 폭"]} · 문 폭{" "}
              {p.widthTerms["문 폭"]} · 문 너비 {p.widthTerms["문 너비"]} · 문틀 {p.widthTerms["문틀"]} · 반입 {p.banip}(중복 제거) ={" "}
              <strong>{p.headline}편</strong>이고, &lsquo;통로 폭&rsquo;만 정확히 찾으면 <strong>{p.strictTongro}편</strong>입니다. 첫
              화면의 큰 숫자는 이 재검증 값 <strong>{p.headline}편</strong>을 씁니다. 제품별 &lsquo;크기를 말한 답변&rsquo;은 정규식 근접
              창 대신 원문을 직접 읽어 <strong>제품 자체의 치수를 말한 답변</strong>만 다시 셌습니다(아래 표). 워시콤보는 6편 →{" "}
              <strong>{DOOR_DATA.products["lg-트롬-오브제컬렉션-워시콤보"]?.sizeMentions ?? 0}편</strong>으로 줄었고(2026-11-29 GPT-6 Luna 답변은
              FC2521 치수라 FC2521에만 남김), B182W13은 4편 그대로입니다. LG 공식 페이지에 단종으로 표시된 워시타워 W2421WAMR은 표에서
              빼 9개 제품입니다.
            </p>
          </div>
        </div>

        <div className="pt-4">
          <DataAudit />
        </div>

        <section id="spec-source-table" aria-label="치수 출처 표" className="mx-auto w-full max-w-[1080px] scroll-mt-12 px-3 pb-4 sm:px-5">
          <div className="border-2 border-[#141413] bg-[#FBF9F3] px-2.5 pb-3 pt-2.5 sm:px-3.5">
            <SpecSourceTable />
          </div>
        </section>

        <section id="direct-read-audit" aria-label="원문 직접 판독 표" className="mx-auto w-full max-w-[1080px] scroll-mt-12 px-3 pb-8 sm:px-5">
          <div className="border-2 border-[#141413] bg-[#FBF9F3] px-2.5 pb-3 pt-2.5 sm:px-3.5">
            <DirectReadAudit />
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1080px] px-3 sm:px-5">
          <p className="flex flex-wrap gap-x-3 gap-y-1 py-3 font-mono text-[10px] text-[#5F5E58]">
            <span className="text-[#141413]">GenRank 카테고리:</span>
            {CATEGORIES.map((c) => (
              <a key={c.key} href={genrankCategoryUrl(c.key)} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
                {c.name} ↗
              </a>
            ))}
          </p>
          <Link href="/" className="inline-flex min-h-[44px] items-center border border-[#141413] px-4 text-sm font-bold">
            ← 첫 화면으로 돌아가기
          </Link>
        </div>
      </main>
    </div>
  );
}
