import { Suspense } from "react";
import { connection } from "next/server";
import RoomApp from "./RoomApp";
import { getRoomCatalog } from "@/lib/catalog";
import { computePresetFitStats } from "@/lib/discover";

export interface RoomExperienceProps {
  presetId?: string;
  initialCategory?: string;
  initialSlug?: string | null;
}

function RoomSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#181A1B]" role="status" aria-live="polite">
      <header className="border-b border-[#F7F5EF]/20 bg-[#181A1B] text-[#F7F5EF]">
        <div className="mx-auto flex h-11 max-w-[1500px] items-center gap-2.5 px-3 sm:h-12 sm:px-5">
          <span className="flex h-7 w-7 items-center justify-center border border-[#F7F5EF]/70 font-mono text-[10px] font-black">R13</span>
          <span className="text-[15px] font-black sm:text-[17px]">내 원룸에 진짜 들어가?</span>
        </div>
      </header>
      <div className="mx-auto max-w-[1500px] px-3 pt-4 sm:px-5">
        <div className="h-8 w-3/4 max-w-lg animate-pulse bg-[#181A1B]/10" />
        <div className="mt-2 h-4 w-full max-w-2xl animate-pulse bg-[#181A1B]/10" />
        <div className="mt-3 h-[42px] w-full max-w-md animate-pulse border border-[#181A1B]/15 bg-[#181A1B]/5" />
        <div className="mt-3 grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)_340px]">
          <div className="hidden h-80 animate-pulse border border-[#181A1B]/15 bg-[#FBF9F3] lg:block lg:order-1" />
          <div className="h-[60vh] animate-pulse border border-[#181A1B]/15 bg-[#FBF9F3] lg:order-2" />
          <div className="h-80 animate-pulse border border-[#181A1B]/15 bg-[#FBF9F3] lg:order-3" />
        </div>
        <p className="mt-4 font-mono text-[10px] text-[#6B6A63]">GenRank API v2 실시간 순위로 AI 추천 가전·가구 팔레트와 데이터 발견을 계산하고 있습니다…</p>
      </div>
    </div>
  );
}

async function Loaded({ presetId, initialCategory, initialSlug }: RoomExperienceProps) {
  await connection();
  const catalog = await getRoomCatalog();
  const presetStats = computePresetFitStats(catalog);
  return <RoomApp catalog={catalog} presetStats={presetStats} presetId={presetId} initialCategory={initialCategory} initialSlug={initialSlug} />;
}

export function RoomExperience(props: RoomExperienceProps) {
  return (
    <Suspense fallback={<RoomSkeleton />}>
      <Loaded {...props} />
    </Suspense>
  );
}
