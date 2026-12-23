import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 py-16 text-[#141413]">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-[#B91C1C]">도면 밖 · 404</p>
      <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">이 주소에는 도면이 없습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-[#2A2A27]">
        요청하신 방 프리셋·카테고리·항목 주소가 없습니다. 첫 화면에서 내 방 치수와 현관문을 정하고 GenRank AI 추천 가전·가구 16개를 놓아 보세요.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href="/" className="inline-flex min-h-[44px] items-center bg-[#141413] px-4 text-sm font-bold text-[#F7F5EF]">
          도면 판정기 첫 화면
        </Link>
        <Link href="/room/5pyeong" className="inline-flex min-h-[44px] items-center border border-[#141413] px-4 text-sm font-bold">
          5평 원룸 300×480cm
        </Link>
      </div>
    </div>
  );
}
