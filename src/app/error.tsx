"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-5 py-16 text-[#10131c]">
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-[#c42a10]">오류 안내</p>
      <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">평면도를 불러오지 못했습니다</h1>
      <p className="mt-3 break-keep text-sm leading-relaxed text-[#525a6b]">
        화면을 그리는 중 문제가 생겼습니다. 순위는 저장본으로 표시되니 잠시 후 다시 시도해 주세요.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center border border-[#10131c] bg-[#10131c] px-4 text-sm font-bold text-white"
        >
          다시 시도
        </button>
        <Link href="/" className="inline-flex min-h-[44px] items-center border border-[#10131c] px-4 text-sm font-bold">
          첫 화면으로
        </Link>
      </div>
    </div>
  );
}
