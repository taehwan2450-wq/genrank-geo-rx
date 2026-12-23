import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomExperience } from "@/components/RoomExperience";
import { ALL_ITEM_PARAMS, getSnapshotCatalog, getSnapshotItem } from "@/lib/catalog";
import { SITE_URL } from "@/lib/catalog-specs";
import { ogImageUrl } from "@/lib/og-url";

export function generateStaticParams() {
  return ALL_ITEM_PARAMS;
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

function findItem(category: string, slugRaw: string) {
  let slug = slugRaw;
  try {
    slug = decodeURIComponent(slugRaw);
  } catch {
    slug = slugRaw;
  }
  const direct = getSnapshotItem(category, slug);
  if (direct) return direct;
  const cat = getSnapshotCatalog().categories.find((c) => c.key === category);
  return cat?.items.find((i) => i.slug === slugRaw || i.slug.normalize("NFC") === slug.normalize("NFC")) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; slug: string }> }): Promise<Metadata> {
  const { category, slug } = await params;
  const it = findItem(category, slug);
  if (!it) return {};
  const title = `${it.name} (${it.categoryName} GenRank ${it.rank}위) — ${fmt(it.w)}×${fmt(it.d)}cm 원룸 배치 간섭 판정 | 내 원룸에 진짜 들어가?`;
  const description = `${it.name} 대표 규격 ${fmt(it.w)}×${fmt(it.d)}×${fmt(it.h)}cm(${it.specSource}). ${it.frontClear > 0 ? it.frontLabel + " · " : ""}${it.backClear > 0 ? it.backLabel + " · " : ""}GenRank 2026-52주 ${it.categoryName} ${it.rank}위. 내 원룸 도면에 놓아 문 열림·통로·창문 가림을 바로 판정합니다.`;
  const og = ogImageUrl({
    layout: "item",
    name: it.name,
    dims: `${fmt(it.w)}×${fmt(it.d)}×${fmt(it.h)}cm`,
    cat: it.categoryName,
    rank: `${it.rank}위`,
  });
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: `/item/${category}/${encodeURIComponent(it.slug)}` },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: `/item/${category}/${encodeURIComponent(it.slug)}`,
      siteName: "내 원룸에 진짜 들어가?",
      images: [{ url: og, width: 1200, height: 630, alt: `${it.name} 원룸 배치 간섭 판정` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function ItemPage({ params }: { params: Promise<{ category: string; slug: string }> }) {
  const { category, slug } = await params;
  const it = findItem(category, slug);
  if (!it) notFound();
  const delta = it.previousRank !== null && it.previousRank !== undefined ? it.previousRank - it.rank : null;
  return (
    <div>
      <RoomExperience initialSlug={it.slug} initialCategory={category} />
      <section className="mx-auto max-w-[1500px] px-3 pb-14 sm:px-5" aria-label="항목 규격 카드">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">
              {it.name} — {it.kindLabel} 규격 카드
            </h2>
            <span className="border border-[#181A1B]/25 px-1.5 py-0.5 font-mono text-[10.5px] font-bold">{it.categoryName}</span>
            <span className="font-mono text-[11px] font-bold text-[#0F6E6E]">
              GenRank 2026-52주 {it.rank}위{delta !== null ? ` (전주 대비 ${delta > 0 ? "+" : ""}${delta}계단)` : ""}
            </span>
            <a href={it.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-mini font-mono text-[10.5px]">
              GenRank 원문 ↗
            </a>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <div className="border border-[#181A1B]/25 bg-[#FFFDF8] p-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6A63]">대표 규격 (가로×깊이×높이)</p>
              <p className="tnum mt-0.5 font-mono text-[22px] font-black leading-none">
                {fmt(it.w)}×{fmt(it.d)}×{fmt(it.h)}
                <span className="ml-1 text-[12px] font-bold text-[#6B6A63]">cm</span>
              </p>
              <p className="mt-1 break-keep text-[10.5px] leading-snug text-[#6B6A63]">출처: {it.specSource}</p>
            </div>
            <div className="border border-[#181A1B]/25 bg-[#FFFDF8] p-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6A63]">도어·전면 여유</p>
              <p className="mt-0.5 text-[13px] font-black text-[#8A5A00]">{it.frontClear > 0 ? it.frontLabel : "없음"}</p>
              <p className="mt-1 break-keep text-[10.5px] leading-snug text-[#6B6A63]">
                {it.frontClear > 0
                  ? `배치 기준 정면(문·화면·앉는 쪽)으로 ${it.frontClear}cm가 비어야 합니다.`
                  : "정면 개폐 여유가 필요한 제품이 아닙니다."}
              </p>
            </div>
            <div className="border border-[#181A1B]/25 bg-[#FFFDF8] p-2.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#6B6A63]">배면 벽면 여유</p>
              <p className="mt-0.5 text-[13px] font-black text-[#0F6E6E]">{it.backClear > 0 ? it.backLabel : "제한 없음"}</p>
              <p className="mt-1 break-keep text-[10.5px] leading-snug text-[#6B6A63]">
                {it.backClear > 0 ? `뒤쪽 벽에서 ${it.backClear}cm 이상 띄워야 합니다.` : "벽에 붙여 놓아도 되는 유형입니다."} {it.note}
              </p>
            </div>
          </div>
          <p className="mt-2 break-keep font-mono text-[10px] text-[#6B6A63]">
            ※ 위 도면은 5평 원룸(300×480cm)에 이 항목을 놓은 상태로 열립니다. 실제 모델·사이즈는 구매 전 실측하고, 도면의 치수 입력으로 직접 조정하세요.
            {it.categoryName} 전체는{" "}
            <Link href={`/palette/${it.category}`} className="font-bold text-[#0F6E6E] underline underline-offset-2">
              {it.categoryName} AI 추천 페이지 →
            </Link>
            에서 볼 수 있습니다.
          </p>
        </div>
      </section>
    </div>
  );
}
