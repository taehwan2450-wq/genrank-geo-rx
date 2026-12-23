import { CATEGORY_BY_KEY, CATEGORIES, ITEMS } from "@/lib/catalog-specs";

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

/**
 * 「치수 출처 표」 — 제조사 공식 스펙 기준 대표 규격.
 * GenRank API v2 에서 오는 값(순위·점수·전주 순위·AI 모델별 언급 수)과 명확히 분리해 표기하는 표.
 */
export function SpecSourceTable({ compact = false }: { compact?: boolean }) {
  return (
    <div data-testid="spec-source-table-inner" className={compact ? "" : "mt-2"}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h3 className="text-[14px] font-black tracking-tight sm:text-[15px]">치수 출처 표 — 제조사 공식 스펙 기준(대표 규격)</h3>
        <span className="font-mono text-[10px] text-[#6B6A63]">출처: 각 제조사 공식 스펙 시트 · {ITEMS.length}개 항목</span>
      </div>
      <p className="mt-1 break-keep font-mono text-[10px] leading-snug text-[#6B6A63]">
        이 표의 가로×깊이×높이·전면/배면 여유는 <strong>제조사 공식 스펙(대표값)</strong>에서 가져온 값입니다. AI 추천 순위·점수·전주 순위·AI 모델별 언급 수는 이 표와
        분리되어 <strong>GenRank API v2 실측 응답</strong>에서만 계산합니다. 실제 모델·사이즈는 구매 전 줄자로 실측하고 도면의 치수 입력으로 조정하세요.
      </p>
      <div className="mt-1.5 overflow-x-auto">
        <table className="w-full min-w-[620px] border-collapse font-mono text-[10.5px]">
          <caption className="sr-only">치수 출처 표 — 제조사 공식 스펙 기준 대표 규격 {ITEMS.length}개 항목</caption>
          <thead>
            <tr className="border-y border-[#181A1B] bg-[#F7F5EF] text-left">
              <th scope="col" className="px-1.5 py-1 font-black">분류</th>
              <th scope="col" className="px-1.5 py-1 font-black">항목</th>
              <th scope="col" className="px-1.5 py-1 font-black">대표 규격 (W×D×H cm)</th>
              <th scope="col" className="px-1.5 py-1 font-black">전면 / 배면 여유</th>
              <th scope="col" className="px-1.5 py-1 font-black">출처 (제조사·공식 스펙)</th>
            </tr>
          </thead>
          {CATEGORIES.map((cat) => (
            <tbody key={cat.key}>
              {ITEMS.filter((it) => it.category === cat.key).map((it) => (
                <tr key={it.slug} className="border-b border-[#181A1B]/15 align-top">
                  <td className="px-1.5 py-1 text-[#6B6A63]">{CATEGORY_BY_KEY[it.category]?.name}</td>
                  <td className="px-1.5 py-1 font-bold">{it.shortName}</td>
                  <td className="tnum px-1.5 py-1">{fmt(it.w)}×{fmt(it.d)}×{fmt(it.h)}</td>
                  <td className="px-1.5 py-1">
                    {it.frontClear > 0 ? it.frontLabel : "—"}
                    {it.backClear > 0 ? ` / ${it.backLabel}` : ""}
                  </td>
                  <td className="px-1.5 py-1 text-[#3A3A36]">{it.specSource}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
