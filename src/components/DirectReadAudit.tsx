import Link from "next/link";
import { DOOR_DATA } from "@/lib/door-rankings";
import { DOOR_PRODUCTS, doorProductPath, fmtCm } from "@/lib/door-products";

/**
 * 2026-12-23 원문 직접 판독 결과 — v14 정규식 근접 창(±200자) 대신 answers.jsonl 원문을
 * 직접 읽어 '그 제품 자체의 크기(W×D×H)'를 말한 답변만 다시 센 표.
 * 값은 scripts/build-door-data.py 가 src/data/door-check-data.json 에 저장한 sizeMentions 를 그대로 읽는다.
 */
export function DirectReadAudit() {
  return (
    <div data-testid="direct-read-audit">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">원문 직접 판독 — 제품 자체 크기를 말한 AI 답변 ({DOOR_PRODUCTS.length}개 제품)</h2>
        <span className="font-mono text-[10px] text-[#5F5E58]">원문: answers.jsonl 정상 3,496편 · 집계: scripts/build-door-data.py</span>
      </div>
      <p className="mt-1 break-keep font-mono text-[10.5px] leading-snug text-[#2A2A27]">
        기존 v14 표의 &lsquo;이름 근처 ±200자 안에 cm/mm 수치&rsquo;는 다른 제품 크기·TV 화면 크기(mm)·일반 설치 예시까지 걸렸습니다.
        예를 들어 워시콤보 6편 중 실제로 워시콤보 자체의 치수를 말한 답변은 1편(2026-11-29 네이버
        AI탭 FH25WAX 70×136×83cm)이었고, 2026-11-29 GPT-6 Luna 답변은 FC2521SX6C의 치수라 FC2521에만 남겨 중복을 뺐습니다. 나머지 4편은 삼성
        비스포크 AI 콤보의 LCD 크기(177.8mm·177mm), 다른 소형 모델 설치 공간(60cm), 특정 모델을 밝히지 않은 일반 깊이(875mm)였습니다. B182W13은 4편
        모두 B182W13 자체 치수였습니다.
      </p>
      <div className="mt-1.5 overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse font-mono text-[10.5px]">
          <caption className="sr-only">원문 직접 판독 — 제품 자체 크기를 말한 AI 답변</caption>
          <thead>
            <tr className="border-y border-[#141413] bg-[#F7F5EF] text-left">
              <th scope="col" className="px-1.5 py-1 font-black">분류</th>
              <th scope="col" className="px-1.5 py-1 font-black">제품</th>
              <th scope="col" className="px-1.5 py-1 font-black">공식 W×D×H (cm)</th>
              <th scope="col" className="px-1.5 py-1 font-black">AI 답변 등장</th>
              <th scope="col" className="px-1.5 py-1 font-black">제품 자체 크기 언급 (직접 판독)</th>
              <th scope="col" className="px-1.5 py-1 font-black">제품 페이지</th>
            </tr>
          </thead>
          <tbody>
            {DOOR_PRODUCTS.map((p) => {
              const a = DOOR_DATA.products[p.slug];
              return (
                <tr key={p.slug} className="border-b border-[#141413]/15 align-top" data-testid={`direct-read-row-${p.slug}`}>
                  <td className="px-1.5 py-1 text-[#5F5E58]">{p.cat}</td>
                  <td className="px-1.5 py-1 font-bold">{p.name}</td>
                  <td className="tnum px-1.5 py-1">
                    {fmtCm(p.w)}×{fmtCm(p.d)}×{fmtCm(p.h)}
                  </td>
                  <td className="tnum px-1.5 py-1">{a?.mentions ?? 0}편</td>
                  <td className="tnum px-1.5 py-1 font-black">{a?.sizeMentions ?? 0}편</td>
                  <td className="px-1.5 py-1">
                    <Link href={doorProductPath(p.slug)} className="font-bold underline">
                      열기
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 break-keep font-mono text-[9.5px] leading-snug text-[#5F5E58]">
        ※ 제품 자체 크기 언급 수는 답변 원문을 사람이 직접 읽고 판정한 답변만 셌습니다. 공식 치수는 제조사 공식 스펙 페이지에서 확인한
        가로×깊이×높이이고, 정확한 출처 URL은 각 제품 페이지에 있습니다.
      </p>
    </div>
  );
}
