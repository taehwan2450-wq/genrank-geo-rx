import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center px-6 py-16 text-stone-900">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">빈 결과 안내 · 404</p>
      <h1 className="display-serif mt-2 text-3xl font-black tracking-tight">찾으시는 페이지가 없습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-stone-600">
        요청하신 업종·브랜드·질문 주소가 없거나 예시 스냅샷에 없는 항목입니다. 홈에서 업종·가게명·초안을 입력해 직접 채점하거나,
        업종별 예시 리포트 목록으로 이동해 주세요.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href="/" className="inline-flex items-center rounded-lg bg-orange-700 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-orange-800">
          홈에서 내 초안 채점
        </Link>
        <Link href="/c/services-health-dental" className="text-xs font-bold text-stone-700 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
          치과 예시 리포트 보기
        </Link>
      </div>
    </div>
  );
}
