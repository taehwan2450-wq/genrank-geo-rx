import { Suspense } from "react";
import { connection } from "next/server";
import RoomApp from "./RoomApp";
import { getRoomCatalog } from "@/lib/catalog";

export interface RoomExperienceProps {
  presetId?: string;
  initialCategory?: string;
  initialSlug?: string | null;
}

function RoomSkeleton() {
  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#141413]" role="status" aria-live="polite">
      <header className="border-b-2 border-[#141413] bg-[#F7F5EF]">
        <div className="mx-auto flex h-10 w-full max-w-[1080px] items-center gap-2 px-3 sm:px-5">
          <span className="flex h-6 w-8 items-center justify-center bg-[#141413] font-mono text-[10px] font-black text-[#F7F5EF]">R14</span>
          <span className="text-[13px] font-black sm:text-[15px]">내 원룸에 진짜 들어가?</span>
        </div>
      </header>
      <div className="mx-auto w-full max-w-[1080px] px-3 pt-2 sm:px-5">
        <div className="h-8 w-2/3 max-w-md animate-pulse bg-[#141413]/10" />
        <div className="mt-2 h-4 w-full max-w-xl animate-pulse bg-[#141413]/10" />
        <div className="mt-3 grid gap-2 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <div className="mx-auto h-[360px] w-full max-w-[352px] animate-pulse border border-[#141413]/15 bg-[#FBF9F3] sm:max-w-[430px] lg:max-w-none" />
          <div className="h-40 animate-pulse border border-[#141413]/15 bg-[#FBF9F3]" />
        </div>
        <p className="mt-3 font-mono text-[10px] text-[#5F5E58]">GenRank API v2 실시간 순위로 AI 추천 가전·가구 팔레트를 준비하고 있습니다…</p>
      </div>
    </div>
  );
}

async function Loaded({ presetId, initialCategory, initialSlug }: RoomExperienceProps) {
  await connection();
  const catalog = await getRoomCatalog();
  return <RoomApp catalog={catalog} presetId={presetId} initialCategory={initialCategory} initialSlug={initialSlug} />;
}

export function RoomExperience(props: RoomExperienceProps) {
  return (
    <Suspense fallback={<RoomSkeleton />}>
      <Loaded {...props} />
    </Suspense>
  );
}
