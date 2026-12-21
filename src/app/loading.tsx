export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6" role="status" aria-live="polite">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">불러오는 중…</p>
      <div className="mt-3 h-10 w-2/3 animate-pulse rounded bg-stone-200" />
      <div className="mt-3 h-4 w-full max-w-2xl animate-pulse rounded bg-stone-200" />
      <div className="mt-2 h-4 w-full max-w-xl animate-pulse rounded bg-stone-200" />
      <p className="mt-6 text-xs text-stone-500">GenRank API 응답과 페이지를 불러오고 있습니다. 응답이 느리면 잠시만 기다려 주세요.</p>
    </div>
  );
}
