"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 py-16 text-stone-900">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-[color:var(--bubble)]">API 오류 안내</p>
      <h1 className="display-serif mt-2 text-2xl font-black leading-tight sm:text-3xl">판독표를 불러오지 못했습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-stone-600">
        GenRank API 또는 Wikimedia API가 일시적으로 느리거나 응답하지 않을 수 있습니다. 잠시 후 다시 시도해 주세요. 같은 날 생성한
        스냅샷으로 대부분 자동 폴백되지만, 이 화면이 보이면 두 API가 동시에 막힌 상태입니다.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center border border-stone-900 bg-stone-900 px-4 text-sm font-bold text-stone-50"
        >
          다시 시도
        </button>
        <Link href="/" className="inline-flex min-h-[44px] items-center border border-stone-900 px-4 text-sm font-bold">
          첫 화면으로
        </Link>
      </div>
    </div>
  );
}
