"use client";

import { useState } from "react";

/** 공유 카드 주소를 클립보드에 복사(모바일에서는 Web Share API 우선). */
export function CopyLinkButton({ path, label = "이 결과 카드 링크 복사" }: { path: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function onCopy() {
    const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function" && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ title: "AI 거품 판독기 — 결과 카드", url });
        setState("copied");
        return;
      }
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        setState("copied");
      } catch {
        setState("failed");
      }
    }
    window.setTimeout(() => setState("idle"), 2200);
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex min-h-[44px] items-center gap-1.5 border border-stone-900 bg-stone-900 px-3.5 py-2 text-xs font-bold text-stone-50 transition hover:bg-stone-800 active:translate-y-px"
    >
      <span aria-hidden="true" className="font-mono text-[11px]">
        {state === "copied" ? "✓" : "⧉"}
      </span>
      {state === "copied" ? "복사됨!" : state === "failed" ? "주소창에서 복사해 주세요" : label}
    </button>
  );
}
