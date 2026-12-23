/**
 * v13 「내 원룸에 진짜 들어가?」 — 클라이언트·서버 공용 카탈로그 사양.
 * - 항목 이름·slug·순위·측정 주차는 GenRank API v2 실측(스냅샷/라이브)에서 오고,
 *   여기에는 '도면에 놓을 때 쓰는 대표 규격(제조사 공식 스펙 기반)'만 정의한다.
 * - 허위 API 데이터 금지: 순위·점수는 절대 여기 하드코딩하지 않는다.
 */

export const SITE_URL = "https://genrank-geo-rx.vercel.app";
export const SITE_NAME = "내 원룸에 진짜 들어가?";
export const WORK_NAME = "내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기";
export const WEEK_SNAPSHOT_START = "2026-12-20";

export function genrankEntityUrl(slug: string): string {
  return `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
}
export function genrankCategoryUrl(key: string): string {
  return `https://www.genrank.com/ko-kr/c/${encodeURIComponent(key)}`;
}

export type ItemKind = "fridge" | "washer" | "air" | "dock" | "stickvac" | "chair" | "bed" | "tv" | "small" | "coffee";

export interface CategorySpec {
  key: string;
  name: string;
  short: string;
  blurb: string;
}

export const CATEGORIES: CategorySpec[] = [
  { key: "products-home-appliances-major", name: "대형 가전", short: "냉장고·세탁건조기", blurb: "AI가 먼저 부르는 대형 가전 — 문 여는 공간까지 셈에 넣어야 합니다." },
  { key: "products-home-air", name: "공기청정·냉난방", short: "공기청정기", blurb: "공기청정기·제습기 타워가 차지하는 바닥과 벽면 흡기 여유." },
  { key: "products-home-vacuums", name: "청소기·로봇청소기", short: "로봇청소기 도크", blurb: "로봇청소기 도크는 앞으로 60cm가 비어야 나옵니다." },
  { key: "products-home-furniture", name: "가구", short: "의자", blurb: "AI 추천 의자 — 앉고 일어나는 앞 공간까지 필요합니다." },
  { key: "products-home-mattresses", name: "매트리스", short: "매트리스", blurb: "매트리스 사이즈 한 장이 원룸 동선을 바꿉니다." },
  { key: "products-electronics-tvs", name: "TV·디스플레이", short: "TV·스탠바이미", blurb: "이동형 TV와 대형 TV의 받침 footprint를 확인합니다." },
  { key: "products-home-appliances-small", name: "소형 주방가전", short: "음식물처리기·에어프라이어", blurb: "주방 상판과 배기 공간을 먼저 재야 합니다." },
  { key: "products-home-coffee-machines", name: "커피머신", short: "에스프레소·캡슐", blurb: "커피머신은 배면 여유와 스팀 공간을 남겨야 합니다." },
];

export const CATEGORY_BY_KEY: Record<string, CategorySpec> = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export interface ItemSpec {
  /** GenRank 엔티티 slug (API rankings의 slug와 정확히 일치) */
  slug: string;
  category: string;
  /** 도면·카드에 쓰는 짧은 이름 */
  shortName: string;
  /** 분류 (표시용) */
  kind: ItemKind;
  kindLabel: string;
  /** 대표 규격: 가로 w × 깊이 d × 높이 h (cm) — rot 0 기준 */
  w: number;
  d: number;
  h: number;
  /** 정면(도어/화면/앉는 쪽) 개폐 여유 cm */
  frontClear: number;
  frontLabel: string;
  /** 배면 벽면 여유 cm */
  backClear: number;
  backLabel: string;
  /** 규격 출처 표기 */
  specSource: string;
  note: string;
}

export const ITEMS: ItemSpec[] = [
  {
    slug: "lg-b182w13", category: "products-home-appliances-major", shortName: "LG B182W13 냉장고", kind: "fridge", kindLabel: "냉장고",
    w: 55.5, d: 58.5, h: 140, frontClear: 55, frontLabel: "문 열림 여유 55cm", backClear: 5, backLabel: "배면 방열 5cm",
    specSource: "LG전자 공식 스펙 555×585×1,400mm", note: "2도어 189L · 문 여는 반경까지 확보",
  },
  {
    slug: "lg-트롬-오브제컬렉션-워시콤보", category: "products-home-appliances-major", shortName: "LG 트롬 워시콤보", kind: "washer", kindLabel: "세탁건조기",
    w: 70, d: 83, h: 99, frontClear: 58, frontLabel: "도어 열림 58cm", backClear: 5, backLabel: "배면 여유 5cm",
    specSource: "LG전자 FH25KA 700×830×990mm · 도어 열림 시 1,410mm", note: "세탁 25kg·건조 15kg 올인원",
  },
  {
    slug: "lg-퓨리케어-360-플러스-as305dwwa", category: "products-home-air", shortName: "LG 퓨리케어 360°", kind: "air", kindLabel: "공기청정기",
    w: 37.6, d: 37.6, h: 107.3, frontClear: 0, frontLabel: "", backClear: 10, backLabel: "흡기 여유 10cm",
    specSource: "LG전자 AS305DWWA 376×376×1,073mm", note: "원형 360° 청정 · 벽에서 10cm",
  },
  {
    slug: "위닉스-타워-프라임-플러스", category: "products-home-air", shortName: "위닉스 타워프라임+", kind: "air", kindLabel: "공기청정기",
    w: 39.5, d: 39.5, h: 80.4, frontClear: 0, frontLabel: "", backClear: 10, backLabel: "흡기 여유 10cm",
    specSource: "위닉스 공식 Ø395×804mm", note: "타워형 · 벽면 흡기 여유 필요",
  },
  {
    slug: "로보락-s10-maxv-ultra", category: "products-home-vacuums", shortName: "로보락 S10 MaxV 도크", kind: "dock", kindLabel: "로봇청소기 도크",
    w: 44, d: 41, h: 47, frontClear: 60, frontLabel: "로봇 진입 60cm", backClear: 0, backLabel: "벽에 붙여 설치",
    specSource: "Roborock 공식 도크 440×409×470mm · 설치 깊이 100cm", note: "도크 앞 60cm가 비어야 로봇이 나옵니다",
  },
  {
    slug: "lg전자-코드제로-a5", category: "products-home-vacuums", shortName: "LG 코드제로 A5", kind: "stickvac", kindLabel: "무선청소기",
    w: 25.1, d: 24.2, h: 102.6, frontClear: 0, frontLabel: "", backClear: 0, backLabel: "",
    specSource: "LG전자 AS520WA 본체 251×1,026×242mm", note: "충전 거치대 footprint 기준(벽면 거치)",
  },
  {
    slug: "시디즈-t50-2세대", category: "products-home-furniture", shortName: "시디즈 T50 2세대", kind: "chair", kindLabel: "사무용 의자",
    w: 68, d: 60, h: 113, frontClear: 30, frontLabel: "앉고 일어남 30cm", backClear: 0, backLabel: "",
    specSource: "시디즈 공식 폭 690×깊이 580~640mm", note: "등받이·팔걸이 포함 footprint",
  },
  {
    slug: "허먼밀러-에어론", category: "products-home-furniture", shortName: "허먼밀러 에어론 B", kind: "chair", kindLabel: "사무용 의자",
    w: 72, d: 70, h: 104, frontClear: 30, frontLabel: "앉고 일어남 30cm", backClear: 0, backLabel: "",
    specSource: "허먼밀러 B사이즈 719×699×935~1,044mm", note: "B 사이즈 기준",
  },
  {
    slug: "지누스-그린티-메모리폼-매트리스", category: "products-home-mattresses", shortName: "지누스 그린티 싱글", kind: "bed", kindLabel: "매트리스",
    w: 100, d: 200, h: 20, frontClear: 0, frontLabel: "", backClear: 0, backLabel: "",
    specSource: "지누스 공식 두께 20cm · 싱글(S) 100×200cm 기준", note: "사이즈별 치수 상이 — 직접 조정하세요",
  },
  {
    slug: "퀵슬립-q4", category: "products-home-mattresses", shortName: "퀵슬립 Q4 퀸", kind: "bed", kindLabel: "매트리스",
    w: 150, d: 200, h: 29, frontClear: 0, frontLabel: "", backClear: 0, backLabel: "",
    specSource: "퀵슬립 Q4 퀸 150×200×29cm 고시", note: "퀸(Q) 기준",
  },
  {
    slug: "lg-스탠바이미-2", category: "products-electronics-tvs", shortName: "LG 스탠바이미 2", kind: "tv", kindLabel: "이동형 TV",
    w: 40, d: 40, h: 126.5, frontClear: 0, frontLabel: "", backClear: 0, backLabel: "",
    specSource: "LG전자 27LX6TPGA 스탠드 398×398mm · 화면 폭 623mm", note: "받침대(스탠드) 기준 footprint",
  },
  {
    slug: "samsung-s95h-oled", category: "products-electronics-tvs", shortName: "삼성 S95H OLED 65″", kind: "tv", kindLabel: "TV",
    w: 150.9, d: 25.7, h: 93.4, frontClear: 0, frontLabel: "", backClear: 5, backLabel: "배면 여유 5cm",
    specSource: "삼성 S95H 65형 스탠드 포함 1,509.5×256.8×933.7mm", note: "65형 스탠드 포함 기준",
  },
  {
    slug: "미닉스-더-플렌더-pro", category: "products-home-appliances-small", shortName: "미닉스 더 플렌더 PRO", kind: "small", kindLabel: "음식물처리기",
    w: 19.5, d: 42.2, h: 34.1, frontClear: 0, frontLabel: "", backClear: 5, backLabel: "배면 여유 5cm",
    specSource: "미닉스 MNFD-120G 고시 195×422×341mm", note: "2L 건조분쇄형 · 상판에 두는 탁상형",
  },
  {
    slug: "재원전자-버디쿡-에어프라이어-3-9l", category: "products-home-appliances-small", shortName: "버디쿡 에어프라이어", kind: "small", kindLabel: "에어프라이어",
    w: 31.9, d: 27.4, h: 32.6, frontClear: 0, frontLabel: "", backClear: 10, backLabel: "열 배출 10cm",
    specSource: "재원전자 BD8002S 319×274×326mm", note: "3.9L 바스켓형 · 뒤쪽 열 배출",
  },
  {
    slug: "breville-barista-express", category: "products-home-coffee-machines", shortName: "Breville 바리스타", kind: "coffee", kindLabel: "에스프레소 머신",
    w: 40.5, d: 33.4, h: 31.6, frontClear: 0, frontLabel: "", backClear: 5, backLabel: "배면 여유 5cm",
    specSource: "Breville 공식 404×333×315mm", note: "포터필터·스팀봉 여유 포함",
  },
  {
    slug: "네스프레소-에센자-미니", category: "products-home-coffee-machines", shortName: "네스프레소 에센자 미니", kind: "coffee", kindLabel: "캡슐 머신",
    w: 8.4, d: 33, h: 20.4, frontClear: 0, frontLabel: "", backClear: 5, backLabel: "배면 여유 5cm",
    specSource: "에센자 미니 C30 고시 84×330×204mm", note: "가로 8.4cm 초슬림",
  },
];

export const ITEM_BY_SLUG: Record<string, ItemSpec> = Object.fromEntries(ITEMS.map((i) => [i.slug, i]));
export const ITEM_BY_ID: Record<string, ItemSpec> = Object.fromEntries(ITEMS.map((i) => [`${i.category}/${i.slug}`, i]));
export const ITEMS_BY_CATEGORY: Record<string, ItemSpec[]> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, ITEMS.filter((i) => i.category === c.key)]),
);
export function itemPath(spec: ItemSpec): string {
  return `/item/${spec.category}/${encodeURIComponent(spec.slug)}`;
}

export type Wall = "top" | "bottom" | "left" | "right";
export type Swing = "in" | "out";
export type Hinge = "low" | "high";

export interface RoomConfig {
  w: number;
  h: number;
  door: { wall: Wall; pos: number; width: number; swing: Swing; hinge: Hinge };
  window: { wall: Wall; pos: number; width: number } | null;
  outlet: { wall: Wall; pos: number } | null;
}

export interface PlacedSeed {
  slug: string;
  x: number;
  y: number;
  rot: number;
}

export interface RoomPreset {
  id: string;
  name: string;
  w: number;
  h: number;
  door: RoomConfig["door"];
  window: RoomConfig["window"];
  outlet: RoomConfig["outlet"];
  placed: PlacedSeed[];
  note: string;
}

export const PRESETS: Record<string, RoomPreset> = {
  "5pyeong": {
    id: "5pyeong", name: "5평 원룸", w: 300, h: 480,
    door: { wall: "bottom", pos: 150, width: 90, swing: "in", hinge: "low" },
    window: { wall: "top", pos: 150, width: 150 },
    outlet: { wall: "right", pos: 150 },
    placed: [
      { slug: "lg-b182w13", x: 15, y: 20, rot: 0 },
      { slug: "lg-트롬-오브제컬렉션-워시콤보", x: 15, y: 150, rot: 0 },
      { slug: "지누스-그린티-메모리폼-매트리스", x: 185, y: 30, rot: 0 },
    ],
    note: "300×480cm · 현관문 90cm 안쪽 열림 · 창문 150cm",
  },
  "6pyeong": {
    id: "6pyeong", name: "6평 원룸", w: 340, h: 520,
    door: { wall: "bottom", pos: 170, width: 90, swing: "in", hinge: "low" },
    window: { wall: "top", pos: 170, width: 170 },
    outlet: { wall: "right", pos: 170 },
    placed: [
      { slug: "lg-b182w13", x: 15, y: 20, rot: 0 },
      { slug: "lg-트롬-오브제컬렉션-워시콤보", x: 15, y: 150, rot: 0 },
      { slug: "지누스-그린티-메모리폼-매트리스", x: 225, y: 30, rot: 0 },
    ],
    note: "340×520cm · 현관문 90cm 안쪽 열림 · 창문 170cm",
  },
  "7p5pyeong": {
    id: "7p5pyeong", name: "7.5평 투룸형", w: 400, h: 550,
    door: { wall: "bottom", pos: 320, width: 90, swing: "in", hinge: "low" },
    window: { wall: "top", pos: 200, width: 180 },
    outlet: { wall: "right", pos: 480 },
    placed: [
      { slug: "lg-b182w13", x: 15, y: 20, rot: 0 },
      { slug: "lg-트롬-오브제컬렉션-워시콤보", x: 15, y: 150, rot: 0 },
      { slug: "지누스-그린티-메모리폼-매트리스", x: 285, y: 30, rot: 0 },
    ],
    note: "400×550cm · 현장 실측 후 문 위치를 맞추세요",
  },
};
export const DEFAULT_PRESET = "5pyeong";
export const PRESET_ORDER = ["5pyeong", "6pyeong", "7p5pyeong"];

export function roomFromPreset(preset: RoomPreset): RoomConfig {
  return {
    w: preset.w,
    h: preset.h,
    door: { ...preset.door },
    window: preset.window ? { ...preset.window } : null,
    outlet: preset.outlet ? { ...preset.outlet } : null,
  };
}

export const WALL_LABEL: Record<Wall, string> = { top: "위쪽 벽", bottom: "아래쪽 벽", left: "왼쪽 벽", right: "오른쪽 벽" };
export const SWING_LABEL: Record<Swing, string> = { in: "안쪽 열림", out: "바깥쪽 열림" };
export const HINGE_LABEL: Record<Hinge, string> = { low: "왼쪽 경첩", high: "오른쪽 경첩" };
