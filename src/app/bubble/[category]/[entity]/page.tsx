import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLinkButton } from "@/components/bubble/CopyLinkButton";
import { Sparkline } from "@/components/bubble/Sparkline";
import { getSnapshotBoard, getSnapshotEntity, listShareParams, BUBBLE_SITE, josa, type BubbleBoard, type BubbleRow } from "@/lib/bubble";
import { displayUrl, formatGap, formatPct, formatViews, gapTone, gapWord } from "@/lib/bubble-format";

export function generateStaticParams() {
  return listShareParams();
}

function findRow(category: string, entity: string): { board: BubbleBoard; row: BubbleRow } | null {
  const board = getSnapshotBoard(category);
  if (!board) return null;
  if (!getSnapshotEntity(category, entity)) return null;
  const slug = decodeURIComponent(entity);
  const row = board.rows.find((r) => r.slug === entity || r.slug === slug || r.slug === slug.normalize("NFC")) ?? null;
  if (!row || !row.wiki) return null;
  return { board, row };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; entity: string }>;
}): Promise<Metadata> {
  const { category, entity } = await params;
  const found = findRow(category, entity);
  if (!found) notFound();
  const { board, row } = found;
  const week = board.week?.isoLabel ?? "측정 주차";
  const gap = formatGap(row.gap);
  const title = `${row.name} — AI ${row.aiRank}위 vs 대중 ${row.publicRank}위 (${gap}) | AI 거품 판독기 ${week}`;
  const description = `${board.category.name} ${week}: GenRank AI 6곳은 ${josa(row.name, "을", "를")} ${row.aiRank}위로 추천했지만, 한국어 위키백과 30일 실제 조회수는 ${formatViews(row.wiki?.totalViews)}(대중 ${row.publicRank}위)입니다. 격차 ${gap} · ${gapWord(row.gap)}. 출처: GenRank.com × Wikimedia Pageviews API`;
  const ogImage = `${BUBBLE_SITE}${row.ogUrl}`;
  return {
    metadataBase: new URL(BUBBLE_SITE),
    title,
    description,
    alternates: { canonical: row.shareUrl },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      url: row.shareUrl,
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${row.name} — AI ${row.aiRank}위 vs 대중 ${row.publicRank}위` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function ShareCardPage({ params }: { params: Promise<{ category: string; entity: string }> }) {
  const { category, entity } = await params;
  const found = findRow(category, entity);
  if (!found) notFound();
  const { board, row } = found;
  const tone = gapTone(row.gap);
  const color = tone === "gem" ? "var(--gem)" : "var(--bubble)";
  const soft = tone === "gem" ? "var(--gem-soft)" : "var(--bubble-soft)";
  const week = board.week;
  const days = row.wiki?.days ?? [];
  const total = row.wiki?.totalViews ?? 0;
  const avg = days.length ? Math.round(total / days.length) : 0;
  const models = board.models;
  const channels = row.overview
    ? models.map((m) => ({ ...m, stat: row.overview?.channels?.[m.key] })).filter((m) => m.stat && m.stat.trials > 0)
    : [];

  return (
    <div className="min-h-screen text-stone-900">
      <header className="border-b border-stone-100/15 bg-stone-900 text-stone-100">
        <div className="mx-auto flex h-11 max-w-4xl items-center justify-between gap-3 px-4 sm:h-12 sm:px-6">
          <Link href="/" className="flex min-h-[44px] items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center border border-stone-100/60 font-mono text-[10px] font-black">BD</span>
            <span className="display-serif text-[15px] font-black sm:text-[17px]">AI 거품 판독기</span>
          </Link>
          <Link href={`/?c=${board.category.key}`} className="inline-flex min-h-[44px] items-center font-mono text-[11px] font-bold text-stone-300 hover:text-stone-50">
            ← {board.category.name} 순위표 전체
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-14 pt-5 sm:px-6 sm:pt-7">
        <p className="font-mono text-[10px] font-black uppercase tracking-[0.14em]" style={{ color }}>
          결과 카드 · {gapWord(row.gap)}
        </p>

        <article className="mt-2 border border-stone-900/20 bg-[#fbf9f3] p-4 sm:p-7" style={{ borderTop: `4px solid ${color}` }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-stone-900/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-stone-700">{board.category.name}</span>
            <span className="font-mono text-[10px] text-stone-500">
              측정 주차 <strong className="text-stone-700">{week?.isoLabel}</strong>
              {week ? ` (${week.basisDate} 기준)` : ""} · 위키 조회 {board.wikiFrom} ~ {board.wikiTo}
            </span>
          </div>

          <h1 className="display-serif mt-2 break-keep text-[32px] font-black leading-[1.05] tracking-tight sm:text-[52px]">{row.name}</h1>

          <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch sm:gap-3">
            <div className="border border-stone-900/25 bg-[#f2eee4] p-3.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-500">AI 6곳 추천 순위 · GenRank</p>
              <p className="mt-1 font-mono text-[34px] font-black leading-none">{row.aiRank}위</p>
              <p className="mt-1 text-[11px] text-stone-600">
                업종 {board.category.brandCount ?? "–"}개 중 · 전주 {row.previousRank ?? "–"}위
              </p>
            </div>
            <div className="hidden items-center justify-center font-mono text-sm font-bold text-stone-400 sm:flex">VS</div>
            <div className="border p-3.5" style={{ borderColor: color, backgroundColor: soft }}>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-600">
                한국어 위키백과 30일 조회수 · 대중 {row.publicRank}위
              </p>
              <p className="mt-1 font-mono text-[34px] font-black leading-none" style={{ color }}>
                {formatViews(total)}
              </p>
              <p className="mt-1 text-[11px] text-stone-600">
                일평균 {formatViews(avg)} · 위키 문서가 연결된 {board.mappedCount}개 중 {row.publicRank}위
              </p>
            </div>
          </div>

          <p className="mt-3 break-keep text-[15px] font-bold leading-snug sm:text-[17px]">
            {row.gap !== null && row.gap > 0 ? (
              <>
                AI는 <span className="font-black">{row.aiRank}위</span>라는데, 사람들은 30일 동안 위키에서{" "}
                <span className="font-black">{formatViews(total)}</span>만 찾았습니다(대중 {row.publicRank}위). 격차{" "}
                <span className="font-black" style={{ color }}>
                  +{row.gap}계단
                </span>{" "}
                — AI가 앞서 미는 <strong>거품</strong>입니다.
              </>
            ) : row.gap !== null && row.gap < 0 ? (
              <>
                사람들은 30일 동안 위키에서 <span className="font-black">{formatViews(total)}</span>나 찾았는데(대중 {row.publicRank}위),
                AI는 겨우 <span className="font-black">{row.aiRank}위</span>로만 꼽았습니다. 격차{" "}
                <span className="font-black" style={{ color }}>
                  −{Math.abs(row.gap)}계단
                </span>{" "}
                — AI가 놓친 <strong>보석</strong>입니다.
              </>
            ) : (
              <>
                AI {row.aiRank}위 · 대중 {row.publicRank}위로 격차가 크지 않은 균형 항목입니다.
              </>
            )}
          </p>

          <div className="mt-4 border-t border-stone-900/15 pt-3" style={{ color }}>
            <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">
              최근 30일 위키 조회 추이 · {row.wiki?.title}
            </h2>
            <div className="mt-1.5">
              <Sparkline days={days} label={`${row.name} 문서`} />
            </div>
          </div>

          <div className="mt-4 grid gap-4 border-t border-stone-900/15 pt-3 sm:grid-cols-2 sm:gap-6">
            <div>
              <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">GenRank AI 6채널 언급 · 최근 4주</h2>
              {channels.length > 0 ? (
                <ul className="mt-2 space-y-1.5">
                  {channels.map((m) => {
                    const s = m.stat!;
                    return (
                      <li key={m.key} className="text-[11px]">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-bold text-stone-800">
                            {m.name} <span className="font-normal text-stone-500">· {m.provider}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-stone-600">
                            {s.mentions}/{s.trials}회 · {formatPct(s.trials ? s.mentions / s.trials : 0)}
                          </span>
                        </div>
                        <div className="mt-0.5 h-1.5 w-full bg-stone-900/[0.07]">
                          <div className="h-full bg-stone-800" style={{ width: `${Math.max(2, (s.trials ? s.mentions / s.trials : 0) * 100)}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-1 text-[11px] text-stone-500">채널별 언급 요약이 없습니다.</p>
              )}
            </div>
            <div>
              <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">GenRank 실측 질문 요약</h2>
              {row.overview && row.overview.questions.length > 0 ? (
                <ol className="mt-2 space-y-1.5">
                  {row.overview.questions.slice(0, 4).map((q, i) => (
                    <li key={q.slug} className="flex gap-2 text-[11px] leading-snug">
                      <span className="mt-px shrink-0 font-mono text-[10px] font-bold text-stone-400">{i + 1}</span>
                      <div className="min-w-0">
                        <p className="break-keep font-medium text-stone-800">“{q.text}”</p>
                        <p className="mt-0.5 font-mono text-[10px] text-stone-500">
                          포함률 <strong className="text-stone-700">{formatPct(q.inclusion)}</strong> · 평균{" "}
                          <strong className="text-stone-700">{q.meanRank.toFixed(1)}위</strong>
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-1 text-[11px] text-stone-500">질문 요약이 없습니다.</p>
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-stone-900/15 pt-3">
            <h2 className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">출처 링크 2종</h2>
            <div className="mt-1 flex flex-col gap-1 text-[11px] font-bold sm:flex-row sm:flex-wrap sm:gap-x-4">
              <a href={row.genrankUrl} target="_blank" rel="noopener noreferrer" className="break-all underline decoration-stone-900/40 underline-offset-2">
                GenRank 원문 · {displayUrl(row.genrankUrl)} ↗
              </a>
              {row.wiki && (
                <a href={row.wiki.url} target="_blank" rel="noopener noreferrer" className="break-all underline decoration-stone-900/40 underline-offset-2">
                  위키백과 문서 · {displayUrl(row.wiki.url)} ↗
                </a>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-900/15 pt-3">
            <CopyLinkButton path={row.shareUrl} label="이 결과 카드 링크 복사" />
            <a
              href={row.ogUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center border border-stone-900 px-3.5 text-xs font-bold hover:bg-stone-900 hover:text-stone-50"
            >
              공유 카드 PNG 열기 (/api/og) ↗
            </a>
            <Link
              href={`/?c=${board.category.key}`}
              className="inline-flex min-h-[44px] items-center border border-stone-900/30 px-3.5 text-xs font-bold text-stone-700 hover:border-stone-900"
            >
              {board.category.name} 순위표 전체 보기 →
            </Link>
          </div>

          <div className="mt-4 border-t border-stone-900/15 pt-3">
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.12em] text-stone-500">공유 카드 미리보기 (1200×630 PNG · /api/og)</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={row.ogUrl} alt={`${row.name} AI 거품 판독기 공유 카드`} width={1200} height={630} className="mt-1.5 w-full border border-stone-900/20" />
            <p className="mt-1 break-all font-mono text-[9px] text-stone-400">
              {BUBBLE_SITE}
              {row.ogUrl}
            </p>
          </div>
        </article>

        <p className="mt-4 break-keep text-[11px] leading-relaxed text-stone-500">
          이 카드의 순위는 {board.snapshotAsOf} 스냅샷 기준(GenRank 한국어 주간 인덱스 {board.weekStart} · Wikimedia Pageviews{" "}
          {board.wikiFrom} ~ {board.wikiTo}, 봇 제외 user)입니다. 실시간 판독표는 첫 화면에서 확인하세요. 출처: GenRank.com ×
          Wikimedia Pageviews API.
        </p>
      </main>
    </div>
  );
}
