import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 py-16 text-[#10131c]">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-[#c42a10]">문 밖 · 404</p>
      <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">이 주소에는 평면도가 없습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-[#525a6b]">
        찾으신 주소가 없습니다. 첫 화면에서 현관문·복도·방문 폭을 넣고 AI 추천 가전이 통과하는지 확인해 보세요. AI 답변 원문 실측
        분석표는 /audit 에 있습니다.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href="/" className="inline-flex min-h-[44px] items-center bg-[#1557d6] px-4 text-sm font-bold text-white">
          첫 화면으로
        </Link>
        <Link href="/audit" className="inline-flex min-h-[44px] items-center border border-[#10131c] px-4 text-sm font-bold">
          데이터 실측 분석표
        </Link>
      </div>
    </div>
  );
}
