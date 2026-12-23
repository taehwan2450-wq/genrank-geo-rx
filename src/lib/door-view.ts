import { SITE_URL } from "./catalog-specs";
import type { ItemLite } from "./door-calc";
import type { DoorItem } from "./door-rankings";

export function toItemLite(i: DoorItem): ItemLite {
  return {
    id: i.id,
    n: i.name,
    k: i.kind,
    w: i.w,
    d: i.d,
    h: i.h,
    slug: i.slug,
    cat: i.cat,
    rank: i.rank,
    all: i.all,
    cm: i.cm,
    entityUrl: i.entityUrl,
    weekIso: i.weekIso,
    weekShort: i.weekShort,
    weekFull: i.weekFull,
    source: i.source,
    ranked: true,
  };
}

export function ownItem(): ItemLite {
  return {
    id: "own",
    n: "직접 입력",
    k: "다른 제품",
    w: 0,
    d: 0,
    slug: "",
    cat: "",
    rank: 0,
    all: 0,
    cm: 0,
    entityUrl: "",
    ranked: false,
  };
}

/** 페이지마다 서로 다른 og:image URL — /api/og 가 title·sub·kicker 로 1200×630 PNG를 그린다. */
export function ogImageUrl(opts: { title: string; sub: string; kicker?: string; meta?: string }): string {
  const sp = new URLSearchParams();
  sp.set("title", opts.title);
  sp.set("sub", opts.sub);
  if (opts.kicker) sp.set("kicker", opts.kicker);
  if (opts.meta) sp.set("meta", opts.meta);
  return `${SITE_URL}/api/og?${sp.toString()}`;
}
