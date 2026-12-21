"use client";

import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-start justify-center px-6 py-16 text-stone-900">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">오류 안내 · Error</p>
      <h1 className="display-serif mt-2 text-3xl font-black tracking-tight">페이지를 보여 주는 중 문제가 생겼습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-stone-600">
        잠시 후 다시 시도해 주세요. 문제가 계속되면 GenRank API 호출 한도(분당 30건)나 네트워크 상태를 확인해 주세요.
        {error?.message ? ` (${error.message})` : ""}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex items-center rounded-lg bg-orange-700 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-orange-800"
      >
        다시 시도
      </button>
      <Link href="/" className="mt-3 text-xs font-bold text-stone-700 underline decoration-orange-300 underline-offset-2 hover:text-orange-800">
        GEO Patch Studio 홈으로
      </Link>
    </div>
  );
}
