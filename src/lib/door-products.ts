/**
 * door-check 제품·카테고리 정적 사양 (클라이언트·서버 공용).
 * - 도면 치수(w, d, h cm)는 제조사 공식 스펙 페이지에서 확인한 값만 둔다.
 * - 순위·점수·측정 주는 여기 두지 않는다 (src/data/rankings-snapshot.json · GenRank API 응답).
 */

export const DOOR_CATEGORIES = [
  {
    key: "products-home-appliances-major",
    label: "대형 가전",
    short: "냉장고·세탁건조기",
    blurb: "AI가 가장 자주 추천하는 냉장고와 세탁건조기. 기사님이 현관에서 돌아가지 않으려면 가로·깊이와 문 폭을 먼저 재야 합니다.",
  },
  {
    key: "products-electronics-tvs",
    label: "TV",
    short: "TV·디스플레이",
    blurb: "스탠드에 세운 대형 TV는 가로가 길어 현관문과 복도 코너에서 먼저 걸립니다.",
  },
] as const;

export type DoorCategoryKey = (typeof DOOR_CATEGORIES)[number]["key"];

export const DOOR_CATEGORY_BY_KEY: Record<string, (typeof DOOR_CATEGORIES)[number]> = Object.fromEntries(
  DOOR_CATEGORIES.map((c) => [c.key, c]),
) as Record<string, (typeof DOOR_CATEGORIES)[number]>;

export interface DoorProductSpec {
  id: string;
  /** 사이트 주소 /p/{slug} */
  slug: string;
  /** GenRank 엔티티 slug (/ko-kr/e/{genrankSlug}) — 순위 응답 매칭에도 쓴다 */
  genrankSlug: string;
  name: string;
  kind: string;
  /** 가로 × 깊이 × 높이 (cm) — 제조사 공식 스펙 */
  w: number;
  d: number;
  h: number;
  catKey: DoorCategoryKey;
  cat: string;
  specSource: string;
  specUrl: string;
}

export const DOOR_PRODUCTS: DoorProductSpec[] = [
  {
    id: "washer",
    slug: "lg-트롬-오브제컬렉션-워시콤보",
    genrankSlug: "lg-트롬-오브제컬렉션-워시콤보",
    name: "LG 트롬 워시콤보",
    kind: "세탁건조기",
    w: 70,
    d: 83,
    h: 99,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 FH25KA 700×830×990mm (도어 열림 시 1,410mm)",
    specUrl: "",
  },
  {
    id: "fridge",
    slug: "lg-b182w13",
    genrankSlug: "lg-b182w13",
    name: "LG B182W13",
    kind: "냉장고",
    w: 55.5,
    d: 58.5,
    h: 140,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 B182W13 555×585×1,400mm (가로×깊이×높이)",
    specUrl: "",
  },
  {
    id: "fridge-rt20",
    slug: "samsung-rt20farl3s9",
    genrankSlug: "삼성-rt20farl3s9",
    name: "삼성 RT20FARL3S9",
    kind: "냉장고",
    w: 55.5,
    d: 63.7,
    h: 144.5,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "삼성전자 RT20FARL3S9 555×1,445×637mm (가로×높이×깊이)",
    specUrl: "https://www.samsung.com/sec/support/model/RT20FARL3S9/",
  },
  {
    id: "fridge-b124",
    slug: "lg-b124w14",
    genrankSlug: "lg-b124w14",
    name: "LG B124W14",
    kind: "냉장고",
    w: 47.5,
    d: 48.7,
    h: 117,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 B124W14 475×1,170×487mm (가로×높이×깊이)",
    specUrl: "https://www.lge.co.kr/product/refrigerators/b124w14",
  },
  {
    id: "fridge-b243",
    slug: "lg-b243w32",
    genrankSlug: "lg-b243w32",
    name: "LG B243W32",
    kind: "냉장고",
    w: 55.5,
    d: 63.7,
    h: 157.3,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 B243W32 555×1,573×637mm (가로×높이×깊이)",
    specUrl: "https://www.lge.co.kr/product/refrigerators/b243w32",
  },
  {
    id: "fridge-b245",
    slug: "lg-b245w22",
    genrankSlug: "lg-b245w22-241l-간냉식",
    name: "LG B245W22",
    kind: "냉장고",
    w: 55.5,
    d: 63.7,
    h: 157.3,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 B245W22 555×1,573×637mm (가로×높이×깊이)",
    specUrl: "https://www.lge.co.kr/product/refrigerators/b245w22",
  },
  {
    id: "washer-fc2521",
    slug: "lg-fc2521tx6c",
    genrankSlug: "lg-트롬-ai-오브제컬렉션-워시콤보-fc2521tx6c",
    name: "LG 트롬 워시콤보 FC2521 (25/21)",
    kind: "세탁건조기",
    w: 70,
    d: 88.5,
    h: 99,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 FC2521TX6C 700×990×885mm (가로×높이×깊이) · 도어 열림 시 1,450mm",
    specUrl: "https://www.lge.co.kr/product/wash-combo/fc2521tx6c",
  },
  {
    id: "washer-tower",
    slug: "lg-w2421wamr",
    genrankSlug: "lg-오브제컬렉션-워시타워-w2421wamr-세탁기-건조기-일체형-화이트",
    name: "LG 오브제컬렉션 워시타워 W2421WAMR",
    kind: "세탁건조기",
    w: 70,
    d: 83,
    h: 189,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "LG전자 W2421WAMR 700×1,890×830mm (가로×높이×깊이) · 도어 열림 시 1,410mm",
    specUrl: "https://www.lge.co.kr/product/all-in-one-laundry/w2421wamr",
  },
  {
    id: "washer-combo",
    slug: "samsung-wd90h25bhw",
    genrankSlug: "삼성-비스포크-ai-콤보-wd90h25bhw",
    name: "삼성 비스포크 AI 콤보 WD90H25BHW",
    kind: "세탁건조기",
    w: 68.6,
    d: 87.5,
    h: 111,
    catKey: "products-home-appliances-major",
    cat: "대형 가전",
    specSource: "삼성전자 WD90H25BHW 686×1,110×875mm (폭×높이×깊이)",
    specUrl: "https://www.samsung.com/sec/support/model/WD90H25BHW/",
  },
  {
    id: "tv",
    slug: "samsung-s95h-oled",
    genrankSlug: "samsung-s95h-oled",
    name: "삼성 S95H 65형",
    kind: "TV, 스탠드 포함",
    w: 150.9,
    d: 25.7,
    h: 93.4,
    catKey: "products-electronics-tvs",
    cat: "TV",
    specSource: "삼성 S95H 65형 스탠드 포함 1,509.5×256.8×933.7mm",
    specUrl: "",
  },
];

export const DOOR_PRODUCT_BY_SLUG: Record<string, DoorProductSpec> = Object.fromEntries(
  DOOR_PRODUCTS.map((p) => [p.slug, p]),
);

export function doorProductPath(slug: string): string {
  return `/p/${encodeURIComponent(slug)}`;
}

export function doorCategoryPath(key: string): string {
  return `/category/${encodeURIComponent(key)}`;
}

export function doorQuestionPath(slug: string): string {
  return `/q/${encodeURIComponent(slug)}`;
}

export function genrankEntityHref(genrankSlug: string): string {
  return `https://www.genrank.com/ko-kr/e/${encodeURIComponent(genrankSlug)}`;
}

export function genrankQuestionHref(slug: string): string {
  return `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;
}

export function genrankCategoryHref(key: string): string {
  return `https://www.genrank.com/ko-kr/c/${encodeURIComponent(key)}`;
}

export function fmtCm(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}
