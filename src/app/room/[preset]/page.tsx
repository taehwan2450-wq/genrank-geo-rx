import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomExperience } from "@/components/RoomExperience";
import { PRESETS, PRESET_ORDER, SITE_URL, WALL_LABEL, SWING_LABEL, HINGE_LABEL, ITEM_BY_SLUG } from "@/lib/catalog-specs";
import { ogImageUrl } from "@/lib/og-url";

export function generateStaticParams() {
  return PRESET_ORDER.map((preset) => ({ preset }));
}

export async function generateMetadata({ params }: { params: Promise<{ preset: string }> }): Promise<Metadata> {
  const { preset } = await params;
  const p = PRESETS[preset];
  if (!p) return {};
  const title = `${p.name} ${p.w}×${p.h}cm — AI 추천 가전·가구 2D 도면 간섭 판정 | 내 원룸에 진짜 들어가?`;
  const description = `${p.name}(${p.w}×${p.h}cm, ${p.note})에 GenRank 2026-52주 AI 추천 가전·가구 16개를 놓아 문 열림 90° 간섭, 60cm 통로, 창문·콘센트 가림, 배면 여유를 2D 도면으로 바로 판정합니다.`;
  const og = ogImageUrl({ layout: "room", preset: preset, name: p.name, dims: `${p.w}×${p.h}cm` });
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: `/room/${preset}` },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: `/room/${preset}`,
      siteName: "내 원룸에 진짜 들어가?",
      images: [{ url: og, width: 1200, height: 630, alt: `${p.name} ${p.w}×${p.h}cm 원룸 도면 간섭 판정` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function RoomPresetPage({ params }: { params: Promise<{ preset: string }> }) {
  const { preset } = await params;
  const p = PRESETS[preset];
  if (!p) notFound();
  const sample = p.placed.map((s) => ITEM_BY_SLUG[s.slug]?.shortName).filter(Boolean);
  return (
    <div>
      <RoomExperience presetId={preset} />
      <section className="mx-auto max-w-[1500px] px-3 pb-14 sm:px-5" aria-label="이 방 프리셋 안내">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">
            {p.name} · {p.w}×{p.h}cm 원룸 도면 프리셋
          </h2>
          <p className="mt-1.5 max-w-4xl break-keep text-[12.5px] leading-relaxed text-[#3A3A36] sm:text-[13.5px]">
            이 페이지는 <strong>{p.name}({p.w}×{p.h}cm, 약 {((p.w * p.h) / 10000 / 3.306).toFixed(1)}평)</strong> 기준으로 열립니다.
            현관문은 {WALL_LABEL[p.door.wall]} 중앙 90cm · {SWING_LABEL[p.door.swing]} · {HINGE_LABEL[p.door.hinge]}이고,
            {p.window ? ` 창문은 ${WALL_LABEL[p.window.wall]} ${p.window.width}cm,` : " 창문은 없음,"}{" "}
            {p.outlet ? ` 콘센트는 ${WALL_LABEL[p.outlet.wall]}에 있습니다.` : " 콘센트는 없습니다."} 기본 배치로 {sample.join(", ")}가 놓여 있습니다.
            도면의 물건을 끌어 옮기거나 90° 회전·치수 수정하면 판정이 실시간으로 바뀝니다.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESET_ORDER.map((id) => {
              const other = PRESETS[id];
              const on = id === preset;
              return (
                <Link
                  key={id}
                  href={`/room/${id}`}
                  className={`inline-flex min-h-[38px] items-center border px-2.5 font-mono text-[11px] font-bold ${
                    on ? "border-[#181A1B] bg-[#181A1B] text-[#F7F5EF]" : "border-[#181A1B]/30 bg-[#FFFDF8] hover:border-[#181A1B]"
                  }`}
                >
                  {other.name} {other.w}×{other.h}cm
                </Link>
              );
            })}
            <Link href="/" className="inline-flex min-h-[38px] items-center border border-[#0F6E6E] px-2.5 font-mono text-[11px] font-bold text-[#0F6E6E]">
              내 방 치수로 직접 설정하기 →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
