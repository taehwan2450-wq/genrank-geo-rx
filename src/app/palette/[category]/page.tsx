import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomExperience } from "@/components/RoomExperience";
import { getSnapshotCatalog } from "@/lib/catalog";
import { ALL_CATEGORY_KEYS } from "@/lib/catalog";
import { CATEGORY_BY_KEY, SITE_URL, genrankCategoryUrl, itemPath } from "@/lib/catalog-specs";
import { ogImageUrl } from "@/lib/og-url";

export function generateStaticParams() {
  return ALL_CATEGORY_KEYS.map((category) => ({ category }));
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  const cat = getSnapshotCatalog().categories.find((c) => c.key === category);
  if (!cat) return {};
  const names = cat.items.map((i) => `${i.name}(${i.rank}위)`).join(" · ");
  const title = `${cat.name} AI 추천 — ${names} 원룸 도면 배치 판정 | 내 원룸에 진짜 들어가?`;
  const description = `GenRank 2026-52주 ${cat.name} AI 추천: ${names}. 각 항목의 대표 규격(가로×깊이×높이 cm)과 문 열림·배면 여유를 확인하고 내 원룸 2D 도면에 놓아 간섭을 판정합니다.`;
  const og = ogImageUrl({ layout: "palette", cat: cat.name, items: cat.items.map((i) => `${i.name} ${i.rank}위`).join(" · "), week: "2026-52주" });
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: `/palette/${category}` },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: `/palette/${category}`,
      siteName: "내 원룸에 진짜 들어가?",
      images: [{ url: og, width: 1200, height: 630, alt: `${cat.name} AI 추천 원룸 배치 판정` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function PaletteCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const cat = getSnapshotCatalog().categories.find((c) => c.key === category);
  if (!cat) notFound();
  const meta = CATEGORY_BY_KEY[category];
  return (
    <div>
      <RoomExperience initialCategory={category} />
      <section className="mx-auto max-w-[1500px] px-3 pb-14 sm:px-5" aria-label="카테고리 항목 안내">
        <div className="border border-[#181A1B]/20 bg-[#FBF9F3] p-3 sm:p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="text-[16px] font-black tracking-tight sm:text-[18px]">
              {cat.name} — GenRank 2026-52주 AI 추천 {cat.items.length}개 항목
            </h2>
            <a href={genrankCategoryUrl(cat.key)} target="_blank" rel="noopener noreferrer" className="genrank-cat font-mono text-[10.5px] font-bold">
              GenRank {cat.name} 전체 순위 ↗
            </a>
          </div>
          <p className="mt-1 max-w-4xl break-keep text-[12.5px] leading-relaxed text-[#3A3A36] sm:text-[13.5px]">{meta?.blurb} {cat.blurb}</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {cat.items.map((it) => (
              <li key={it.slug} className="border border-[#181A1B]/20 bg-[#FFFDF8] p-2.5">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <strong className="text-[14px] font-black">{it.name}</strong>
                  <span className="font-mono text-[10.5px] font-bold text-[#0F6E6E]">GenRank {it.rank}위 · {it.kindLabel}</span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-[#3A3A36]">
                  대표 규격 {fmt(it.w)}×{fmt(it.d)}×{fmt(it.h)}cm · {it.frontClear > 0 ? `${it.frontLabel} · ` : ""}
                  {it.backClear > 0 ? `${it.backLabel}` : it.frontClear > 0 ? "" : "전면 여유 없음"}
                </p>
                <p className="mt-0.5 break-keep text-[11px] leading-snug text-[#6B6A63]">
                  출처: {it.specSource} — {it.note}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-x-3 font-mono text-[10.5px]">
                  <Link href={itemPath(it)} className="font-bold text-[#0F6E6E] underline underline-offset-2">
                    규격 카드 →
                  </Link>
                  <a href={it.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-mini">
                    GenRank 원문 ↗
                  </a>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 break-keep font-mono text-[10px] text-[#6B6A63]">
            ※ 순위·점수는 GenRank API v2 실측 스냅샷(2026-52주)이며, 위 도면에서는 실시간 API 응답으로 갱신됩니다. 다른 카테고리는{" "}
            <Link href="/" className="underline">
              첫 화면 팔레트
            </Link>
            에서 고를 수 있습니다.
          </p>
        </div>
      </section>
    </div>
  );
}
