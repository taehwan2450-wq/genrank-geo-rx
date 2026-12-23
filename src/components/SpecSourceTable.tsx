import { CATEGORY_BY_KEY, CATEGORIES, ITEMS } from "@/lib/catalog-specs";
import { AUDIT_SPEC_BY_SLUG } from "@/lib/answer-audit";

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

/**
 * 「치수 출처 표」 — 제조사 공식 스펙 기준 대표 규격 + AI 답변 원문 대조(3,496편).
 * GenRank API v2 에서 오는 값(순위·점수·전주 순위·AI 모델별 언급 수)과 분리해 표기한다.
 */
export function SpecSourceTable({ compact = false }: { compact?: boolean }) {
  const zeroCount = ITEMS.filter((it) => AUDIT_SPEC_BY_SLUG[it.slug]?.zero).length;
  return (
    <div data-testid="spec-source-table-inner" className={compact ? "" : "mt-2"}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">치수 출처 표 — 제조사 공식 스펙 16개 · AI 답변 대조</h2>
        <span className="font-mono text-[10px] text-[#5F5E58]">출처: 각 제조사 공식 스펙 시트 · 출처: GenRank.com · {ITEMS.length}개 항목</span>
      </div>
      <p data-testid="spec-audit-zero-count" className="mt-1 break-keep font-mono text-[10.5px] leading-snug text-[#2A2A27]">
        이 표의 가로×깊이×높이·전면/배면 여유는 <strong>제조사 공식 스펙(대표값)</strong>입니다. 오른쪽 ‘AI 답변 대조’는 v14 정규식 집계(이름 근처 ±같은 문단에 cm/mm 수치)입니다 — <strong className="text-[#B91C1C]">16개 중 {zeroCount}개 제품은 이름은 불리지만 cm/mm 수치가 한 번도 붙지 않았습니다.</strong> 아래 &lsquo;원문 직접 판독&rsquo; 표가 2026-12-23 다시 읽은 최종 값입니다(예: 워시콤보 6편 → 1편, FC2521 중복 1편은 FC2521에만 남김).
      </p>
      <div className="mt-1.5 overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse font-mono text-[10.5px]">
          <caption className="sr-only">치수 출처 표 — 제조사 공식 스펙 기준 대표 규격 {ITEMS.length}개 항목과 AI 답변 원문 대조</caption>
          <thead>
            <tr className="border-y border-[#141413] bg-[#F7F5EF] text-left">
              <th scope="col" className="px-1.5 py-1 font-black">분류</th>
              <th scope="col" className="px-1.5 py-1 font-black">항목</th>
              <th scope="col" className="px-1.5 py-1 font-black">대표 규격 (W×D×H cm)</th>
              <th scope="col" className="px-1.5 py-1 font-black">전면 / 배면 여유</th>
              <th scope="col" className="px-1.5 py-1 font-black">AI 답변 대조 (3,496편)</th>
              <th scope="col" className="px-1.5 py-1 font-black">출처 (제조사·공식 스펙)</th>
            </tr>
          </thead>
          {CATEGORIES.map((cat) => (
            <tbody key={cat.key}>
              {ITEMS.filter((it) => it.category === cat.key).map((it) => {
                const ai = AUDIT_SPEC_BY_SLUG[it.slug];
                return (
                  <tr key={it.slug} data-testid={`spec-row-${it.slug}`} className="border-b border-[#141413]/15 align-top">
                    <td className="px-1.5 py-1 text-[#5F5E58]">{CATEGORY_BY_KEY[it.category]?.name}</td>
                    <td className="px-1.5 py-1 font-bold">{it.shortName}</td>
                    <td className="tnum px-1.5 py-1">
                      {fmt(it.w)}×{fmt(it.d)}×{fmt(it.h)}
                    </td>
                    <td className="px-1.5 py-1">
                      {it.frontClear > 0 ? it.frontLabel : "—"}
                      {it.backClear > 0 ? ` / ${it.backLabel}` : ""}
                    </td>
                    <td className="px-1.5 py-1">
                      {ai ? (
                        <span className="flex flex-col gap-0.5">
                          <span>
                            언급 <strong>{ai.answersMentioning}편</strong> · 수치 동반 <strong>{ai.answersWithCmMmNear}편</strong>
                          </span>
                          {ai.zero ? (
                            <span
                              data-testid={`spec-zero-${it.slug}`}
                              className="inline-flex w-fit border border-[#B91C1C] bg-[#F7E3E0] px-1 py-0.5 font-black text-[#B91C1C]"
                            >
                              AI 언급 수치 0건
                            </span>
                          ) : null}
                          <a href={ai.entityUrl} target="_blank" rel="noopener noreferrer" className="genrank-mini break-all text-[9.5px] font-bold">
                            genrank.com/ko-kr/e/{it.slug} ↗
                          </a>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-1.5 py-1 text-[#2A2A27]">{it.specSource}</td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      <p className="mt-1.5 break-keep font-mono text-[9.5px] leading-snug text-[#5F5E58]">
        ※ ‘수치 동반’은 제품 이름 언급 주변(±같은 문단)에 cm/mm 단위 숫자가 함께 나온 답변 수를 정규식으로 센 값입니다. 대표 규격은 사이즈별로 다를 수 있으니 구매 전 줄자로 실측하고 도면의 치수 입력으로 조정하세요.
      </p>
    </div>
  );
}
