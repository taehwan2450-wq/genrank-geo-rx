"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 py-16 text-[#141413]">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-[#B91C1C]">오류 안내</p>
      <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">도면 판정기를 불러오지 못했습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-[#2A2A27]">
        GenRank API v2 응답이 일시적으로 느리거나 화면을 그리는 중 문제가 생겼습니다. 대부분의 경우 실측 스냅샷(2026-52주)으로 자동 폴백되지만,
        이 화면이 보이면 잠시 후 다시 시도해 주세요.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center border border-[#141413] bg-[#141413] px-4 text-sm font-bold text-[#F7F5EF]"
        >
          다시 시도
        </button>
        <Link href="/" className="inline-flex min-h-[44px] items-center border border-[#141413] px-4 text-sm font-bold">
          첫 화면으로
        </Link>
      </div>
    </div>
  );
}
