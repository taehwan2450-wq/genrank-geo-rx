import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 py-16 text-stone-900">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-[color:var(--bubble)]">빈 결과 안내 · 404</p>
      <h1 className="display-serif mt-2 text-2xl font-black leading-tight sm:text-3xl">이 항목은 이번 주 판독표에 없습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-stone-600">
        요청하신 업종 또는 항목 주소가 없거나, 이번 주에는 한국어 위키백과 문서가 연결되지 않아 집계에서 제외된 항목입니다. 첫
        화면에서 8개 업종의 AI 거품과 놓친 보석을 확인해 주세요.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href="/" className="inline-flex min-h-[44px] items-center bg-stone-900 px-4 text-sm font-bold text-stone-50">
          AI 거품 판독기 첫 화면
        </Link>
        <Link href="/?c=content-music-trot" className="inline-flex min-h-[44px] items-center border border-stone-900 px-4 text-sm font-bold">
          트로트 판독표 보기
        </Link>
      </div>
    </div>
  );
}
